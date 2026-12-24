import { render, screen, waitFor } from '@testing-library/react';
import { useContext } from 'react';
import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../api';
import { useOrderDeepLink } from '../../../hooks/useOrderDeepLink';
import OrdersContext from '../../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../../test/orderFixtures';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { OrderStatusHistory } from '../../../types/Order';
import OrderDetails from '../OrderDetails.component';
import ChangeHistory from './ChangeHistory.component';

const historyRow = (id: number): OrderStatusHistory => ({
    id,
    status: 'DESIGN',
    executionStatus: null,
    closingComment: null,
    creationTime: '2026-12-01T10:00:00',
    user: 'marko',
});

const Dashboard = () => {
    useOrderDeepLink();
    const { selectedOrder } = useContext(OrdersContext);
    return selectedOrder ? <OrderDetails /> : null;
};

beforeEach(() => {
    vi.spyOn(orderService, 'getDeadlineCounts').mockResolvedValue({
        late: 0,
        atRisk: 0,
    });
});

describe('Order change notifications: history deep link', () => {
    it('Deep link highlights the history row', async () => {
        const scrollIntoView = vi.fn();
        window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
        const order = buildOrder({
            id: 5,
            statusHistory: [historyRow(41), historyRow(42)],
        });
        vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
            buildPage({ data: [order] })
        );
        vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);

        const { container } = renderWithProviders(
            <OrdersProvider>
                <Dashboard />
            </OrdersProvider>,
            { url: '/dashboard?orderId=5&historyId=42' }
        );

        await waitFor(() =>
            expect(
                container.querySelector('[data-history-id="42"]')
            ).toHaveClass('change-history__row--linked')
        );
        expect(
            container.querySelector('[data-history-id="41"]')
        ).not.toHaveClass('change-history__row--linked');
        expect(scrollIntoView).toHaveBeenCalled();
        expect(
            screen.getByRole('tab', { name: 'Change history' })
        ).toHaveAttribute('aria-selected', 'true');
        expect(window.location.search).toBe('');
    });

    it('opens the order only when the history id is unknown', async () => {
        const order = buildOrder({ id: 5, statusHistory: [historyRow(41)] });
        vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
            buildPage({ data: [order] })
        );
        vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);

        const { container } = renderWithProviders(
            <OrdersProvider>
                <Dashboard />
            </OrdersProvider>,
            { url: '/dashboard?orderId=5&historyId=999' }
        );

        await waitFor(() =>
            expect(
                container.querySelector('[data-history-id="41"]')
            ).not.toBeNull()
        );
        expect(
            container.querySelector('.change-history__row--linked')
        ).toBeNull();
    });

    it.each([
        [404, 'The order from the link was not found.'],
        [500, 'Could not load the order.'],
    ])(
        'Failed link load with status %s shows the matching message',
        async (status, message) => {
            vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
                buildPage({ data: [] })
            );
            vi.spyOn(orderService, 'getOrder').mockRejectedValue(
                new AxiosError('failed', 'ERR', undefined, undefined, {
                    status,
                } as never)
            );
            vi.spyOn(console, 'error').mockImplementation(() => {});

            const { showSnackbar } = renderWithProviders(
                <OrdersProvider>
                    <Dashboard />
                </OrdersProvider>,
                { url: '/dashboard?orderId=5' }
            );

            await waitFor(() =>
                expect(showSnackbar).toHaveBeenCalledWith(message, 'error')
            );
            expect(showSnackbar).toHaveBeenCalledTimes(1);
        }
    );

    it('clears the linked history id once it is consumed', async () => {
        const setLinkedHistoryId = vi.fn();
        const context = {
            linkedHistoryId: 42,
            setLinkedHistoryId,
        } as unknown as React.ContextType<typeof OrdersContext>;

        render(
            <OrdersContext.Provider value={context}>
                <ChangeHistory
                    orderId={5}
                    statusHistory={[historyRow(41), historyRow(42)]}
                />
            </OrdersContext.Provider>
        );

        await waitFor(() =>
            expect(setLinkedHistoryId).toHaveBeenCalledWith(null)
        );
    });
});
