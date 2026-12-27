import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosResponse } from 'axios';
import { Link, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService, publicTenantService } from '../../api';
import { buildOrder } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { OrderTracking } from '../../types/Order';
import IdTrackingPage from './IdTracking.page';

describe('Active orders management: missing expected completion date', () => {
    it('A missing expected completion date shows "Not set" (public tracking page)', async () => {
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Shop',
            slug: 'shop',
            logoUrl: null,
            socialLink: null,
            features: ['order-extension'],
            accentColor: null,
            backgroundColor: null,
            textColor: null,
            mutedTextColor: null,
            subtleTextColor: null,
        });
        const { id, trackingId, name, description, status } = buildOrder();
        const tracked: OrderTracking = {
            id,
            trackingId,
            name,
            description,
            status,
            postalService: '',
            postalCode: '',
            plannedEndingDate: null,
            lastUpdatedDate: '2026-12-01',
            legalEntity: false,
            amountLeftToPay: 200,
        };
        vi.spyOn(orderService, 'trackOrder').mockResolvedValue(tracked);

        renderWithProviders(
            <Routes>
                <Route
                    path="/track/:tenantSlug/:trackingId"
                    element={<IdTrackingPage />}
                />
            </Routes>,
            { url: '/track/shop/TRACK-42' }
        );

        expect(await screen.findByText('Not set')).toBeInTheDocument();
    });
});

describe('Show actual completion date on the tracking page', () => {
    const EXPECTED_DUE =
        '.id-tracking-details__order-info__container--expected-due';

    beforeEach(() => {
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Shop',
            slug: 'shop',
            logoUrl: null,
            socialLink: null,
            features: ['order-extension'],
            accentColor: null,
            backgroundColor: null,
            textColor: null,
            mutedTextColor: null,
            subtleTextColor: null,
        });
    });

    const renderTracking = async (overrides: Partial<OrderTracking>) => {
        const { id, trackingId, name, description } = buildOrder();
        vi.spyOn(orderService, 'trackOrder').mockResolvedValue({
            id,
            trackingId,
            name,
            description,
            status: 'SEWING',
            statusHistory: [],
            postalService: '',
            postalCode: '',
            plannedEndingDate: '2026-12-15',
            lastUpdatedDate: '2026-12-01',
            legalEntity: false,
            amountLeftToPay: 200,
            ...overrides,
        });
        const { container } = renderWithProviders(
            <Routes>
                <Route
                    path="/track/:tenantSlug/:trackingId"
                    element={<IdTrackingPage />}
                />
            </Routes>,
            { url: '/track/shop/TRACK-42' }
        );
        await screen.findByText(name);
        return container.querySelector<HTMLElement>(EXPECTED_DUE);
    };

    it('DONE order shows the date it was moved to done', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: '2026-11-20T14:30:00',
        });
        expect(row).not.toBeNull();
        const r = within(row!);
        expect(r.getByText(/Done date:/)).toBeInTheDocument();
        expect(r.getByText('20.11.2026')).toBeInTheDocument();
        expect(r.queryByText('15.12.2026')).not.toBeInTheDocument();
        expect(r.queryByText(/Expected Completion/)).not.toBeInTheDocument();
    });

    it('Non-DONE order shows the planned date as before', async () => {
        const row = await renderTracking({ status: 'SEWING' });
        const r = within(row!);
        expect(r.getByText(/Expected Completion/)).toBeInTheDocument();
        expect(r.getByText('15.12.2026')).toBeInTheDocument();
    });

    it('Row keeps its wrapper and className', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: '2026-11-20T14:30:00',
        });
        expect(row).toHaveTextContent('20.11.2026');
        expect(row?.tagName).toBe('DIV');
    });

    it('Row hidden for pending extensions', async () => {
        const row = await renderTracking({
            status: 'PENDING',
            extension: true,
        });
        expect(row).toBeNull();
    });

    it('DONE order with null completion date shows "Not set"', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: null,
        });
        expect(within(row!).getByText('Not set')).toBeInTheDocument();
        expect(within(row!).queryByText('15.12.2026')).not.toBeInTheDocument();
    });

    it('DONE order with missing completion date shows "Not set"', async () => {
        const row = await renderTracking({ status: 'DONE' });
        expect(within(row!).getByText('Not set')).toBeInTheDocument();
    });

    it('Non-DONE order with a stray completion date shows the planned date', async () => {
        const row = await renderTracking({
            status: 'PRINTING',
            dateWhenMovedToDone: '2026-11-20',
        });
        const r = within(row!);
        expect(r.getByText('15.12.2026')).toBeInTheDocument();
        expect(r.queryByText('20.11.2026')).not.toBeInTheDocument();
    });

    it.each([
        { legalEntity: false, shown: '5001' },
        { legalEntity: true, shown: '6001' },
    ])(
        'Amount left to pay is $shown when legal entity is $legalEntity',
        async ({ legalEntity, shown }) => {
            await renderTracking({
                legalEntity,
                amountLeftToPay: 5001,
                amountLeftToPayWithTax: 6001,
            });
            expect(
                screen.getByText('Amount Left to Pay:').parentElement
            ).toHaveTextContent(`Amount Left to Pay:${shown}`);
        }
    );
});

describe('The tracking page offers editing only when the server says so', () => {
    const TYPED_NAME = 'Away kit';
    const HIDDEN_ROWS = [
        'Amount Left to Pay:',
        'Last Updated:',
        'Expected Completion:',
    ];
    const EDITABLE_VALUES = [
        { value: 'true', editable: true },
        { value: 'false', editable: false },
        { value: 'missing', editable: undefined },
    ];

    const buildPendingRequest = (
        overrides: Partial<OrderTracking> = {}
    ): OrderTracking => {
        const { id, trackingId, name, description } = buildOrder();
        return {
            id,
            trackingId,
            name,
            description,
            status: 'PENDING',
            extension: true,
            postalService: '',
            postalCode: '',
            plannedEndingDate: '2026-12-15',
            lastUpdatedDate: '2026-12-01',
            legalEntity: false,
            amountLeftToPay: 200,
            contactInfo: {
                fullName: 'Pat Smith',
                phoneNumber: '0641234567',
                address: 'Main 1',
                city: 'Novi Sad',
                zipCode: '21000',
            },
            ...overrides,
        };
    };

    const renderRequest = async (request: OrderTracking) => {
        vi.spyOn(orderService, 'trackOrder').mockResolvedValue(request);
        const view = renderWithProviders(
            <Routes>
                <Route
                    path="/track/:tenantSlug/:trackingId"
                    element={<IdTrackingPage />}
                />
            </Routes>,
            { url: '/track/shop/TRACK-42' }
        );
        await screen.findByText(request.name);
        return view;
    };

    const queryEditButton = () =>
        screen.queryByTestId('EditIcon')?.closest('button') ?? null;

    const nameField = () =>
        screen.queryByRole('textbox', { name: 'Team name' });

    const openFormAndTypeName = async () => {
        const user = userEvent.setup();
        await user.click(queryEditButton()!);
        await user.clear(nameField()!);
        await user.type(nameField()!, TYPED_NAME);
        return user;
    };

    beforeEach(() => {
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Shop',
            slug: 'shop',
            logoUrl: null,
            socialLink: null,
            features: ['order-extension'],
            accentColor: null,
            backgroundColor: null,
            textColor: null,
            mutedTextColor: null,
            subtleTextColor: null,
        });
    });

    it('Editable request shows the edit button, which opens the form', async () => {
        await renderRequest(buildPendingRequest({ editable: true }));
        expect(nameField()).not.toBeInTheDocument();

        await userEvent.setup().click(queryEditButton()!);

        expect(nameField()).toHaveValue('Jerseys');
    });

    it.each(EDITABLE_VALUES.slice(1))(
        'No edit button when editable is $value',
        async ({ editable }) => {
            await renderRequest(buildPendingRequest({ editable }));

            expect(queryEditButton()).not.toBeInTheDocument();
            expect(nameField()).not.toBeInTheDocument();
        }
    );

    it.each(EDITABLE_VALUES)(
        'Pending request hides amount, last change and expected date when editable is $value',
        async ({ editable }) => {
            await renderRequest(buildPendingRequest({ editable }));

            for (const label of HIDDEN_ROWS) {
                expect(screen.queryByText(label)).not.toBeInTheDocument();
            }
        }
    );

    it.each<{ kind: string } & Partial<OrderTracking>>([
        { kind: 'pending order that is not a request', extension: false },
        { kind: 'request in a later stage', status: 'DESIGN' },
    ])(
        'Amount, last change and expected date show for a $kind',
        async ({ extension = true, status = 'PENDING' }) => {
            await renderRequest(buildPendingRequest({ extension, status }));

            for (const label of HIDDEN_ROWS) {
                expect(screen.getByText(label)).toBeInTheDocument();
            }
        }
    );

    it('Open form closes when the page moves to a request that is not editable', async () => {
        vi.spyOn(orderService, 'trackOrder').mockImplementation(
            async (_slug: string, trackingId: string) =>
                trackingId === 'TRACK-42'
                    ? buildPendingRequest({ editable: true })
                    : buildPendingRequest({
                          trackingId,
                          name: 'Hoodies',
                          editable: false,
                      })
        );
        renderWithProviders(
            <>
                <Link to="/track/shop/OTHER">other request</Link>
                <Routes>
                    <Route
                        path="/track/:tenantSlug/:trackingId"
                        element={<IdTrackingPage />}
                    />
                </Routes>
            </>,
            { url: '/track/shop/TRACK-42' }
        );
        await screen.findByText('Jerseys');
        const user = await openFormAndTypeName();

        await user.click(screen.getByText('other request'));

        expect(await screen.findByText('Hoodies')).toBeInTheDocument();
        expect(nameField()).not.toBeInTheDocument();
    });

    it('Request becomes editable again on a fresh page load', async () => {
        const firstLoad = await renderRequest(
            buildPendingRequest({ editable: false })
        );
        expect(queryEditButton()).not.toBeInTheDocument();
        firstLoad.unmount();

        await renderRequest(buildPendingRequest({ editable: true }));

        expect(queryEditButton()).toBeInTheDocument();
    });

    it.each([
        { editable: true, button: 'shown' },
        { editable: false, button: 'hidden' },
    ])(
        'Successful save with editable $editable leaves the edit button $button',
        async ({ editable }) => {
            vi.spyOn(orderService, 'editExtension').mockResolvedValue(
                buildPendingRequest({ name: TYPED_NAME, editable })
            );
            const { showSnackbar } = await renderRequest(
                buildPendingRequest({ editable: true })
            );
            const user = await openFormAndTypeName();

            await user.click(screen.getByRole('button', { name: 'Save' }));

            expect(await screen.findByText(TYPED_NAME)).toBeInTheDocument();
            expect(nameField()).not.toBeInTheDocument();
            expect(Boolean(queryEditButton())).toBe(editable);
            expect(showSnackbar).toHaveBeenCalledWith(
                'Extension request updated',
                'success'
            );
        }
    );

    it('Keeps what the save response leaves out', async () => {
        const { id, trackingId, contactInfo } = buildPendingRequest();
        vi.spyOn(orderService, 'editExtension').mockResolvedValue({
            id,
            trackingId,
            contactInfo,
            name: TYPED_NAME,
            status: 'PENDING',
            extension: true,
            editable: true,
        });
        await renderRequest(buildPendingRequest({ editable: true }));
        const shown = () =>
            document.querySelector('.id-tracking-details__order-info')
                ?.textContent;
        const before = shown();
        const user = await openFormAndTypeName();

        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect(await screen.findByText(TYPED_NAME)).toBeInTheDocument();
        expect(shown()).toBe(before?.replace('Jerseys', TYPED_NAME));
    });

    it('Refused save shows the error, keeps the typed text and leaves the details unchanged', async () => {
        const editExtension = vi
            .spyOn(orderService, 'editExtension')
            .mockRejectedValue(
                new AxiosError('failed', undefined, undefined, undefined, {
                    status: 409,
                } as AxiosResponse)
            );
        const { showSnackbar } = await renderRequest(
            buildPendingRequest({ editable: true })
        );
        const user = await openFormAndTypeName();

        await user.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Failed to update extension request',
                'error'
            )
        );
        expect(editExtension).toHaveBeenCalledTimes(1);
        expect(nameField()).toHaveValue(TYPED_NAME);

        await user.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(nameField()).not.toBeInTheDocument();
        expect(screen.getByText('Jerseys')).toBeInTheDocument();
        expect(screen.queryByText(TYPED_NAME)).not.toBeInTheDocument();
    });
});
