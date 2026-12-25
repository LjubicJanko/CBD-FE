import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError } from 'axios';
import { useContext, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import privateClient from '../../api/privateClient';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Order } from '../../types/Order';
import { privileges } from '../../util/util';
import OrderDetails from './OrderDetails.component';

const DATE_LABEL = 'New expected completion date';

const OpenOrder = ({ id }: { id: number }) => {
    const { setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return null;
};

const setToday = (date: string) => vi.setSystemTime(new Date(`${date}T10:00:00`));

const renderOrderDetails = (
    order: Order,
    options: { roles?: string[] } = {}
) => {
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [order] })
    );
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    return renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
            <OrderDetails />
        </OrdersProvider>,
        {
            privileges: [privileges.ORDER_PAUSE, privileges.ORDER_CANCEL],
            roles: options.roles,
            url: '/dashboard',
        }
    );
};

const pausedOrder = () =>
    buildOrder({ executionStatus: 'PAUSED', plannedEndingDate: null });

const openReactivateConfirmation = async () => {
    const user = userEvent.setup();
    await user.click(
        await screen.findByRole('button', { name: 'Reactivate' })
    );
    return user;
};

const confirmButton = () => screen.getByRole('button', { name: 'Confirm' });

describe('Active orders management: reactivating a paused order', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        setToday('2026-12-06');
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('Reactivate modal is prefilled with today plus two weeks', async () => {
        renderOrderDetails(pausedOrder());

        await openReactivateConfirmation();

        expect(
            screen.getByText('Are you sure you want to reactivate this order?')
        ).toBeInTheDocument();
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('20.12.2026');
    });

    it('Past dates cannot be chosen in the reactivate date picker', async () => {
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(
            screen.getByRole('button', { name: /choose date/i })
        );
        const calendar = await screen.findByRole('grid');

        expect(within(calendar).getByRole('gridcell', { name: '5' })).toBeDisabled();
        expect(
            within(calendar).getByRole('gridcell', { name: '6' })
        ).not.toBeDisabled();
    });

    it('Confirm is disabled while the date is empty', async () => {
        const put = vi.spyOn(privateClient, 'put');
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(screen.getByLabelText(DATE_LABEL));
        await user.keyboard('{Control>}a{/Control}{Backspace}');

        // A focused empty field shows only the section placeholders.
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('DD.MM.YYYY');
        expect(confirmButton()).toBeDisabled();
        // A disabled MUI button can't be clicked (pointer-events: none).
        await expect(user.click(confirmButton())).rejects.toThrow();
        expect(put).not.toHaveBeenCalled();
    });

    it('Confirm is disabled for a manually typed past date', async () => {
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(screen.getByLabelText(DATE_LABEL));
        await user.keyboard('{Control>}a{/Control}');
        await user.paste('01.12.2026');

        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('01.12.2026');
        expect(confirmButton()).toBeDisabled();
    });

    it('Confirm is disabled for an incomplete typed date', async () => {
        const put = vi.spyOn(privateClient, 'put');
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(screen.getByLabelText(DATE_LABEL));
        await user.keyboard('{Control>}a{/Control}{Backspace}');
        await user.keyboard('24');

        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('24.MM.YYYY');
        expect(confirmButton()).toBeDisabled();
        await expect(user.click(confirmButton())).rejects.toThrow();
        expect(put).not.toHaveBeenCalled();
    });

    it('Today can be chosen as the new date', async () => {
        const put = vi.spyOn(privateClient, 'put').mockResolvedValue({
            data: buildOrder({
                executionStatus: 'ACTIVE',
                plannedEndingDate: '2026-12-06',
            }),
        });
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(
            screen.getByRole('button', { name: /choose date/i })
        );
        await user.click(
            within(await screen.findByRole('grid')).getByRole('gridcell', {
                name: '6',
            })
        );
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('06.12.2026');
        expect(confirmButton()).toBeEnabled();
        await user.click(confirmButton());

        expect(put).toHaveBeenCalledWith(
            '/orders/changeExecutionStatus/42',
            expect.objectContaining({
                executionStatus: 'ACTIVE',
                plannedEndingDate: '2026-12-06',
            })
        );
    });

    it('Confirming reactivation sends the new date', async () => {
        const reactivated = buildOrder({
            executionStatus: 'ACTIVE',
            plannedEndingDate: '2026-12-24',
        });
        const put = vi
            .spyOn(privateClient, 'put')
            .mockResolvedValue({ data: reactivated });
        renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(
            screen.getByRole('button', { name: /choose date/i })
        );
        await user.click(
            within(await screen.findByRole('grid')).getByRole('gridcell', {
                name: '24',
            })
        );
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('24.12.2026');
        await user.click(confirmButton());

        expect(put).toHaveBeenCalledWith(
            '/orders/changeExecutionStatus/42',
            expect.objectContaining({
                executionStatus: 'ACTIVE',
                plannedEndingDate: '2026-12-24',
            })
        );
        expect(await screen.findByText('24.12.2026')).toBeInTheDocument();
        expect(screen.queryByLabelText(DATE_LABEL)).not.toBeInTheDocument();
        expect(screen.queryByText('PAUSED')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Reactivate' })
        ).not.toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Pause' })
        ).toBeInTheDocument();
    });

    it('Reactivation fails', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(privateClient, 'put').mockRejectedValue(new Error('boom'));
        const { showSnackbar } = renderOrderDetails(pausedOrder());
        const user = await openReactivateConfirmation();

        await user.click(confirmButton());

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Could not change the order status. Please try again.',
                'error'
            )
        );
        expect(screen.getByText('PAUSED')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Reactivate' })
        ).toBeInTheDocument();
    });

    it.each([
        {
            refusal: 'the access denied description',
            description: 'You are not authorized to access this resource',
            message:
                'Only a company admin can change the status of an archived or canceled order.',
        },
        {
            refusal: 'another description',
            description: 'Tenant is suspended',
            message: 'Could not change the order status. Please try again.',
        },
    ])(
        'A forbidden status change with $refusal shows the matching message',
        async ({ description, message }) => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            vi.spyOn(privateClient, 'put').mockRejectedValue(
                new AxiosError('failed', 'ERR', undefined, undefined, {
                    status: 403,
                    data: { description },
                } as never)
            );
            const { showSnackbar } = renderOrderDetails(pausedOrder());
            const user = await openReactivateConfirmation();

            await user.click(confirmButton());

            await waitFor(() =>
                expect(showSnackbar).toHaveBeenCalledWith(message, 'error')
            );
            expect(showSnackbar).toHaveBeenCalledTimes(1);
        }
    );

    it('Default date is recomputed each time the modal opens', async () => {
        renderOrderDetails(pausedOrder());
        await screen.findByRole('button', { name: 'Reactivate' });

        setToday('2026-12-07');
        const user = await openReactivateConfirmation();
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('21.12.2026');

        await user.click(screen.getByRole('button', { name: 'Back' }));
        setToday('2026-12-08');
        await openReactivateConfirmation();
        expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('22.12.2026');
    });

    it.each([
        { from: 'ACTIVE', to: 'PAUSED', action: 'Pause', note: true },
        { from: 'ACTIVE', to: 'CANCELED', action: 'Cancel', note: true },
        { from: 'CANCELED', to: 'ACTIVE', action: 'Restore', note: false },
    ] as const)(
        'Other status changes do not ask for a date ($from -> $to)',
        async ({ from, to, action, note }) => {
            const put = vi
                .spyOn(privateClient, 'put')
                .mockResolvedValue({
                    data: buildOrder({ executionStatus: to }),
                });
            renderOrderDetails(buildOrder({ executionStatus: from }), {
                roles: ['company_admin'],
            });
            const user = userEvent.setup();

            await user.click(
                await screen.findByRole('button', { name: action })
            );
            expect(screen.queryByLabelText(DATE_LABEL)).not.toBeInTheDocument();
            if (note) {
                await user.type(
                    screen.getByRole('textbox', { name: 'Comment' }),
                    'reason'
                );
            }
            await user.click(confirmButton());

            await waitFor(() => expect(put).toHaveBeenCalled());
            const [url, body] = put.mock.calls[0];
            expect(url).toBe('/orders/changeExecutionStatus/42');
            expect(body).toMatchObject({ executionStatus: to });
            expect(body).not.toHaveProperty('plannedEndingDate');
        }
    );
});

describe('Active orders management: missing expected completion date', () => {
    it('A missing expected completion date shows "Not set" (order details)', async () => {
        renderOrderDetails(pausedOrder());

        expect(await screen.findByText('Not set')).toBeInTheDocument();
    });
});

describe('Restoring an undated order asks for a new expected date', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        setToday('2026-12-07');
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    const undatedOrder = (executionStatus: 'CANCELED' | 'ARCHIVED') =>
        buildOrder({
            executionStatus,
            status: executionStatus === 'ARCHIVED' ? 'DONE' : 'SEWING',
            plannedEndingDate: null,
        });

    const renderAsAdmin = (order: Order) =>
        renderOrderDetails(order, { roles: ['company_admin'] });

    const clickRestore = async () => {
        const user = userEvent.setup();
        await user.click(
            await screen.findByRole('button', { name: 'Restore' })
        );
        return user;
    };

    it.each(['CANCELED', 'ARCHIVED'] as const)(
        'Restoring an undated canceled/archived order shows the date modal (%s)',
        async (executionStatus) => {
            renderAsAdmin(undatedOrder(executionStatus));

            await clickRestore();

            expect(
                screen.getByText(
                    'Are you sure you want to restore this order to active?'
                )
            ).toBeInTheDocument();
            expect(screen.getByLabelText(DATE_LABEL)).toHaveValue('21.12.2026');
            expect(
                screen.queryByRole('textbox', { name: 'Comment' })
            ).not.toBeInTheDocument();
        }
    );

    it('Confirming sends the date', async () => {
        const changeExecutionStatus = vi
            .spyOn(orderService, 'changeExecutionStatus')
            .mockResolvedValue(
                buildOrder({
                    executionStatus: 'ACTIVE',
                    status: 'SEWING',
                    plannedEndingDate: '2026-12-21',
                })
            );
        renderAsAdmin(undatedOrder('CANCELED'));
        const user = await clickRestore();

        await user.click(confirmButton());

        expect(changeExecutionStatus).toHaveBeenCalledWith(
            42,
            'ACTIVE',
            '',
            '2026-12-21'
        );
        expect(await screen.findByText('21.12.2026')).toBeInTheDocument();
        expect(screen.queryByLabelText(DATE_LABEL)).not.toBeInTheDocument();
        expect(screen.queryByText('Not set')).not.toBeInTheDocument();
    });

    it('Restoring an order that still has a date is unchanged', async () => {
        const put = vi.spyOn(privateClient, 'put').mockResolvedValue({
            data: buildOrder({ executionStatus: 'ACTIVE' }),
        });
        renderAsAdmin(
            buildOrder({
                executionStatus: 'CANCELED',
                plannedEndingDate: '2026-12-10',
            })
        );
        const user = await clickRestore();

        expect(screen.queryByLabelText(DATE_LABEL)).not.toBeInTheDocument();
        await user.click(confirmButton());

        await waitFor(() => expect(put).toHaveBeenCalled());
        const [url, body] = put.mock.calls[0];
        expect(url).toBe('/orders/changeExecutionStatus/42');
        expect(body).toMatchObject({ executionStatus: 'ACTIVE' });
        expect(body).not.toHaveProperty('plannedEndingDate');
    });

    it('Restore failure keeps the status', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(privateClient, 'put').mockRejectedValue(new Error('boom'));
        const { showSnackbar } = renderAsAdmin(undatedOrder('CANCELED'));
        const user = await clickRestore();

        await user.click(confirmButton());

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Could not change the order status. Please try again.',
                'error'
            )
        );
        expect(screen.getByText('CANCELED')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Restore' })
        ).toBeInTheDocument();
        expect(screen.getByText('Not set')).toBeInTheDocument();
    });
});
