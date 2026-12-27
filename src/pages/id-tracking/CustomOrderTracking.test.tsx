import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosResponse } from 'axios';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService, publicTenantService } from '../../api';
import {
    buildCustomOrder,
    buildTenant,
    buildTracked,
} from '../../test/customOrderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { OrderTracking } from '../../types/Order';
import IdTrackingPage from './IdTracking.page';

const open = async (changes: Partial<OrderTracking> = {}) => {
    const track = vi
        .spyOn(orderService, 'trackOrder')
        .mockResolvedValue(buildTracked(changes));
    const result = renderWithProviders(
        <Routes>
            <Route
                path="/track/:tenantSlug/:trackingId"
                element={<IdTrackingPage />}
            />
        </Routes>,
        { url: '/track/acme/ABCD1234' }
    );
    await screen.findByText('ID: ABCD1234');
    return { ...result, track, user: userEvent.setup() };
};

const editButton = () => screen.queryByRole('button', { name: 'Edit' });

const save = () => screen.getByRole('button', { name: 'Save' });

const refused = (status: number) =>
    new AxiosError('refused', undefined, undefined, undefined, {
        status,
        data: {},
    } as AxiosResponse);

beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue(
        buildTenant()
    );
});

describe('Tracking a customer order', () => {
    it('shows the summary, drawings without the logo image, contact info and that a logo was added', async () => {
        await open();

        expect(screen.getByText('Your request')).toBeInTheDocument();
        expect(screen.getByText('Classic stripes')).toBeInTheDocument();
        expect(screen.getByText('Added')).toBeInTheDocument();
        expect(screen.getByText('Marko Markovic')).toBeInTheDocument();
        expect(document.querySelectorAll('svg image')).toHaveLength(0);
        expect(screen.queryByRole('button', { name: /download/i })).toBeNull();
    });

    it('hides amount and dates while Pending and does not promise printing', async () => {
        await open();

        expect(screen.queryByText('Amount Left to Pay:')).toBeNull();
        expect(screen.queryByText('Expected Completion:')).toBeNull();
        expect(
            screen.getByText(/before work on the design starts/)
        ).toHaveTextContent('You can still edit it until then.');
    });

    it('promises editing only while the order is editable', async () => {
        await open({ editable: false });
        expect(
            screen.getByText(/before work on the design starts/)
        ).toBeInTheDocument();
        expect(screen.queryByText(/You can still edit it/)).toBeNull();
    });

    it('says nothing about contact or editing once canceled', async () => {
        await open({ executionStatus: 'CANCELED', editable: false });
        expect(
            screen.queryByText(/before work on the design starts/)
        ).toBeNull();
        expect(screen.queryByText(/You can still edit it/)).toBeNull();
    });

    it('leaves out the generated description', async () => {
        await open({ description: 'Football full kit, 3 pieces' });
        expect(screen.queryByText('Football full kit, 3 pieces')).toBeNull();
    });

    it.each([
        ['CANCELED', 'This order is canceled.'],
        ['PAUSED', 'This order is paused.'],
    ] as const)('shows that the order is %s', async (status, message) => {
        await open({ executionStatus: status });
        expect(screen.getByText(message)).toBeInTheDocument();
    });

    it('shows the stored template name without a drawing for an unknown template', async () => {
        const [design] = buildCustomOrder().designs;
        await open({
            customOrder: buildCustomOrder({
                designs: [
                    {
                        ...design,
                        templateKey: 'retired',
                        templateName: 'Old favourite',
                    },
                ],
            }),
        });
        expect(screen.getByText('Old favourite')).toBeInTheDocument();
        expect(document.querySelectorAll('.summary__drawings')).toHaveLength(0);
    });
});

describe('Edit form on the tracking page', () => {
    it('has no Edit action for a non-editable order', async () => {
        await open({ editable: false });
        expect(editButton()).toBeNull();
    });

    it('has one edit control and no extension pencil button', async () => {
        await open({ extension: false });
        expect(screen.getAllByTestId('EditIcon')).toHaveLength(1);
        expect(editButton()).toBeInTheDocument();
    });

    it('offers contact, team name, lines and no locked choices', async () => {
        const { user } = await open();
        await user.click(editButton()!);

        expect(
            screen.getByRole('textbox', { name: 'Team or order name' })
        ).toHaveValue('Falcons');
        expect(screen.getByDisplayValue('Petrovic')).toBeInTheDocument();
        expect(screen.getByDisplayValue('0601234567')).toBeInTheDocument();
        expect(screen.queryByRole('radio')).toBeNull();
        expect(document.querySelector('input[type="file"]')).toBeNull();
        expect(
            screen.queryByRole('textbox', { name: 'Describe your design' })
        ).toBeNull();
        expect(screen.queryByText('Extend Order')).toBeNull();
    });

    it('sends a JSON PUT and the returned order replaces the shown one', async () => {
        const edit = vi
            .spyOn(orderService, 'editCustomOrder')
            .mockResolvedValue(buildTracked({ name: 'Hawks' }));
        const { user } = await open();
        await user.click(editButton()!);
        const name = screen.getByRole('textbox', {
            name: 'Team or order name',
        });
        await user.clear(name);
        await user.type(name, 'Hawks');
        await user.click(save());

        expect(edit).toHaveBeenCalledWith('acme', 'ABCD1234', {
            name: 'Hawks',
            printTeamName: false,
            contactInfo: buildTracked().contactInfo,
            designs: [
                {
                    variant: 'HOME',
                    kitRole: 'PLAYER',
                    lines: buildCustomOrder().designs[0].lines,
                },
            ],
        });
        expect(await screen.findAllByText('Hawks')).not.toHaveLength(0);
        expect(screen.queryByText('Falcons')).toBeNull();
    });

    it('focuses the first invalid field on Save', async () => {
        const edit = vi.spyOn(orderService, 'editCustomOrder');
        const { user } = await open();
        await user.click(editButton()!);
        const name = screen.getByRole('textbox', {
            name: 'Team or order name',
        });
        await user.clear(name);
        await user.click(save());

        expect(edit).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(
            'Team name is a required field.'
        );
        expect(name).toHaveFocus();
    });

    it('reloads the order and says it can no longer be edited on 409', async () => {
        vi.spyOn(orderService, 'editCustomOrder').mockRejectedValue(
            refused(409)
        );
        const { user, track, showSnackbar } = await open();
        await user.click(editButton()!);
        track.mockResolvedValue(
            buildTracked({ editable: false, status: 'DESIGN' })
        );
        await user.click(save());

        expect(
            await screen.findByText('Status: DESIGN', { exact: false })
        ).toBeInTheDocument();
        expect(showSnackbar).toHaveBeenCalledWith(
            'This order can no longer be edited.',
            'error'
        );
        expect(editButton()).toBeNull();
    });

    it('keeps every entry after a network failure', async () => {
        vi.spyOn(orderService, 'editCustomOrder').mockRejectedValue(
            new AxiosError('offline')
        );
        const { user } = await open();
        await user.click(editButton()!);
        await user.click(save());

        expect(
            await screen.findByText(/could not reach the server/)
        ).toBeInTheDocument();
        expect(screen.getByDisplayValue('Petrovic')).toBeInTheDocument();
        expect(save()).toBeEnabled();
    });
});
