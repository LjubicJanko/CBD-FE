import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosResponse } from 'axios';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService, publicTenantService } from '../../api';
import { blockNetwork } from '../../test/blockNetwork';
import { buildDraft, buildTenant } from '../../test/customOrderFixtures';
import { deferred } from '../../test/deferred';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Draft } from '../../util/customOrder/draft';
import { loadDraft, saveDraft } from '../../util/customOrder/draftStorage';
import { Step } from '../../util/customOrder/validation';
import CustomOrderPage from './CustomOrder.page';

vi.mock('../../components/jersey-preview/jerseyScene', () => ({
    createJerseyScene: () => Promise.reject(new Error('no WebGL')),
}));

const URL_PATH = '/custom-order/acme';

const renderPage = () => {
    renderWithProviders(
        <Routes>
            <Route
                path="/custom-order/:tenantSlug"
                element={<CustomOrderPage />}
            />
            <Route path="/track/:tenantSlug/:id" element={<p>tracking</p>} />
        </Routes>,
        { url: URL_PATH }
    );
    return userEvent.setup();
};

const openAt = async (step: Step, changes: Partial<Draft> = {}) => {
    saveDraft('acme', {
        draft: buildDraft(changes),
        step,
        hadLogo: false,
        hadReference: false,
    });
    const user = renderPage();
    await screen.findByRole('heading', { level: 2 });
    return user;
};

const next = () => screen.getByRole('button', { name: 'Next' });
const send = () => screen.getByRole('button', { name: 'Send order' });
const step = () => screen.getByRole('heading', { level: 2 }).textContent;

const refused = (status: number, description = '') =>
    new AxiosError('refused', undefined, undefined, undefined, {
        status,
        data: { description },
    } as AxiosResponse);

const mockCreate = () => vi.spyOn(orderService, 'createCustomOrder');

beforeEach(() => {
    sessionStorage.clear();
    blockNetwork();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue(
        buildTenant()
    );
});

describe('Page unavailable', () => {
    it('shows not found for a tenant without "custom-order"', async () => {
        vi.mocked(publicTenantService.getTenantBySlug).mockResolvedValue(
            buildTenant(['order-extension', 'banners'])
        );
        renderPage();
        expect(
            await screen.findByText(/couldn't find|not found|double-check/i)
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    });

    it('shows not found for an unknown tenant', async () => {
        vi.mocked(publicTenantService.getTenantBySlug).mockRejectedValue(
            new Error('404')
        );
        renderPage();
        await waitFor(() =>
            expect(screen.queryByRole('progressbar')).toBeNull()
        );
        expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    });
});

describe('Wizard', () => {
    it('keeps the basics when going Back and describes a full kit without socks', async () => {
        const user = renderPage();
        await screen.findByRole('button', { name: 'Next' });
        expect(
            screen.getByText('Jersey and shorts, no socks')
        ).toBeInTheDocument();

        await user.click(screen.getByRole('radio', { name: /Football/ }));
        await user.click(screen.getByRole('radio', { name: /Full kit/ }));
        await user.click(screen.getByRole('radio', { name: /^Template/ }));
        await user.click(next());
        expect(step()).toBe('Kits');
        await user.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('radio', { name: /Full kit/ })).toBeChecked();
        expect(screen.getByRole('radio', { name: /Football/ })).toBeChecked();
    });

    it('announces an inline message and focuses the first invalid field', async () => {
        const user = renderPage();
        await screen.findByRole('button', { name: 'Next' });
        await user.click(next());

        expect(screen.getAllByRole('alert')[0]).toHaveTextContent(
            'Choose a sport.'
        );
        await waitFor(() =>
            expect(
                screen.getByRole('radio', { name: /Football/ })
            ).toHaveFocus()
        );
    });

    it('lets each design keep its own template and offers no color input', async () => {
        const user = await openAt('design', {
            away: true,
            templates: {},
        });
        const radio = (group: string, name: string) =>
            within(screen.getByRole('radiogroup', { name: group })).getByRole(
                'radio',
                { name }
            );
        await user.click(radio('Home kit · Player', 'Classic stripes'));
        await user.click(radio('Away kit · Player', 'Meadow hoops'));

        expect(radio('Home kit · Player', 'Classic stripes')).toBeChecked();
        expect(radio('Away kit · Player', 'Meadow hoops')).toBeChecked();
        expect(document.querySelector('input[type="color"]')).toBeNull();
    });

    it('offers one brief and a reference image instead of templates for a custom design', async () => {
        await openAt('design', { designType: 'CUSTOM', templates: {} });

        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(
            screen.getByRole('textbox', { name: 'Describe your design' })
        ).toHaveAttribute('maxlength', '2000');
        expect(screen.getByLabelText('Reference image')).toBeInTheDocument();
        expect(screen.getByLabelText('Logo')).toBeInTheDocument();
    });

    it('rejects a wrong file type on selection', async () => {
        await openAt('design');
        fireEvent.change(screen.getByLabelText('Logo'), {
            target: {
                files: [new File(['x'], 'a.gif', { type: 'image/gif' })],
            },
        });
        expect(
            await screen.findByText(
                'Only PNG, JPEG and WEBP images are accepted.'
            )
        ).toBeInTheDocument();
    });

    it('asks before overwriting away entries when copying from home', async () => {
        const user = await openAt('players', {
            away: true,
            entries: {
                HOME_PLAYER: {
                    named: true,
                    rows: [{ id: 'h', name: 'Home', number: '4', size: 'L' }],
                    quantities: {},
                },
                AWAY_PLAYER: {
                    named: true,
                    rows: [{ id: 'a', name: 'Away', number: '5', size: 'S' }],
                    quantities: {},
                },
            },
        });
        await user.click(
            screen.getByRole('button', {
                name: 'Copy players and sizes from home',
            })
        );
        expect(screen.getByDisplayValue('Away')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
        expect(screen.getAllByDisplayValue('Home')).toHaveLength(2);
    });

    it('warns about a repeated number and still opens the next step', async () => {
        const user = await openAt('players', {
            entries: {
                HOME_PLAYER: {
                    named: true,
                    rows: [
                        { id: '1', name: '', number: '10', size: 'L' },
                        { id: '2', name: '', number: '10', size: 'M' },
                    ],
                    quantities: {},
                },
            },
        });
        expect(
            screen.getByText('Home kit: same number used more than once: 10')
        ).toBeInTheDocument();
        await user.click(next());
        expect(step()).toBe('Contact');
    });

    it('asks before discarding names when the names switch is turned off', async () => {
        const user = await openAt('players');
        await user.click(
            screen.getByRole('checkbox', { name: 'Print names and numbers' })
        );
        expect(screen.getByDisplayValue('Petrovic')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
        expect(screen.queryByDisplayValue('Petrovic')).toBeNull();
        expect(screen.getByRole('textbox', { name: 'M' })).toHaveValue('1');
    });

    it('asks before discarding templates when the design type changes', async () => {
        const user = await openAt('basics');
        await user.click(screen.getByRole('radio', { name: /Custom design/ }));
        expect(screen.getByRole('radio', { name: /^Template/ })).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
        expect(
            screen.getByRole('radio', { name: /Custom design/ })
        ).toBeChecked();
    });
});

describe('No 3D available', () => {
    it('shows flat front and back drawings and the order can still be sent', async () => {
        const create = mockCreate().mockResolvedValue({ trackingId: 'T1' });
        const user = await openAt('review');

        expect(
            await screen.findByRole('img', {
                name: /Jersey preview.*Front$/,
            })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: /Jersey preview.*Back$/ })
        ).toBeInTheDocument();
        await user.click(send());
        expect(create).toHaveBeenCalledTimes(1);
    });
});

describe('Review and send', () => {
    it('lists everything with an edit link per section', async () => {
        const user = await openAt('review');

        expect(screen.getByText('Petrovic')).toBeInTheDocument();
        expect(screen.getByText('Marko Markovic')).toBeInTheDocument();
        ['Basics', 'Kits', 'Design', 'Players and sizes', 'Contact'].forEach(
            (section) =>
                expect(
                    screen.getByRole('button', {
                        name: new RegExp(`^Edit: ${section}`),
                    })
                ).toBeInTheDocument()
        );
        await user.click(
            screen.getByRole('button', { name: 'Edit: Players and sizes' })
        );
        expect(step()).toBe('Players and sizes');
    });

    it('creates one request when Send is pressed twice', async () => {
        const create = mockCreate().mockReturnValue(deferred<never>().promise);
        const user = await openAt('review');
        await user.dblClick(send());
        expect(create).toHaveBeenCalledTimes(1);
    });
});

describe('While the order is being sent', () => {
    it('shows progress and blocks Back and Send', async () => {
        mockCreate().mockReturnValue(deferred<never>().promise);
        const user = await openAt('review');
        await user.click(send());

        expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
        expect(send()).toBeDisabled();
        expect(within(send()).getByRole('progressbar')).toBeInTheDocument();
    });
});

describe('Player rows', () => {
    it('name each field after its player', async () => {
        await openAt('players', {
            entries: {
                HOME_PLAYER: {
                    named: true,
                    rows: [
                        { id: '1', name: '', number: '', size: 'L' },
                        { id: '2', name: '', number: '', size: 'M' },
                    ],
                    quantities: {},
                },
            },
        });
        ['Name', 'No.', 'Size'].forEach((field) =>
            [1, 2].forEach((row) =>
                expect(
                    screen.getByLabelText(`${field}, player ${row}`)
                ).toBeInTheDocument()
            )
        );
    });
});

describe('Success screen', () => {
    it('copies the ID and link, clears the draft and OK opens tracking', async () => {
        mockCreate().mockResolvedValue({ trackingId: 'ABCD1234' });
        const user = await openAt('review');
        const write = vi.spyOn(navigator.clipboard, 'writeText');
        await user.click(send());

        expect(await screen.findByText('ABCD1234')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Copy ID' }));
        expect(write).toHaveBeenLastCalledWith('ABCD1234');
        await user.click(
            screen.getByRole('button', { name: 'Copy tracking link' })
        );
        expect(write).toHaveBeenLastCalledWith(
            `${window.location.origin}/track/acme/ABCD1234`
        );
        expect(loadDraft('acme')).toBeNull();
        const entries = window.history.length;
        await user.click(screen.getByRole('button', { name: 'OK' }));
        expect(screen.getByText('tracking')).toBeInTheDocument();
        expect(window.location.pathname).toBe('/track/acme/ABCD1234');
        expect(window.history.length).toBe(entries);
    });
});

describe('Draft survives a reload', () => {
    it('restores the entries and asks for the files again', async () => {
        saveDraft('acme', {
            draft: buildDraft(),
            step: 'design',
            hadLogo: true,
            hadReference: false,
        });
        renderPage();

        expect(await screen.findByDisplayValue('Falcons')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Files are not kept after a reload. Please add them again.'
            )
        ).toBeInTheDocument();
    });
});

describe('Server refusal on send', () => {
    it.each([
        [403, 'Ordering is not available at the moment.'],
        [404, 'We could not find that order or company.'],
        [413, 'The files are too large.'],
        [
            429,
            'The daily limit of orders has been reached. Please try again later.',
        ],
        [
            400,
            'Some entries were not accepted. Please check them and try again.',
        ],
    ])('answering %i is explained', async (status, message) => {
        mockCreate().mockRejectedValue(refused(status));
        const user = await openAt('review');
        await user.click(send());
        expect(await screen.findByText(message)).toBeInTheDocument();
        expect(send()).toBeEnabled();
    });

    it('shows a mappable 400 on its field', async () => {
        mockCreate().mockRejectedValue(
            refused(400, 'Zip code is required and must be 4-6 digits')
        );
        const user = await openAt('review');
        await user.click(send());
        expect(
            await screen.findByText('Zip code is invalid')
        ).toBeInTheDocument();
        expect(step()).toBe('Contact');
        await user.click(screen.getByRole('button', { name: 'Back' }));
        await user.click(next());
        await user.click(next());
        expect(step()).toBe('Review');
    });

    it('keeps every entry after a network failure and allows a retry', async () => {
        const create = mockCreate().mockRejectedValue(new AxiosError('off'));
        const user = await openAt('review');
        await user.click(send());
        expect(
            await screen.findByText(/could not reach the server/)
        ).toBeInTheDocument();
        expect(screen.getByText('Petrovic')).toBeInTheDocument();
        await user.click(send());
        expect(create).toHaveBeenCalledTimes(2);
    });
});
