import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import useQueryParams from '../../hooks/useQueryParams';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import OrdersContext from './Orders.context';
import OrdersProvider from './Orders.provider';

const QueryParamButtons = () => {
    const { setQParam, removeQParam } = useQueryParams();
    return (
        <>
            <button onClick={() => setQParam('orderId', '42')}>
                add order link
            </button>
            <button onClick={() => removeQParam('orderId')}>
                remove order link
            </button>
            <button onClick={() => setQParam('search-term', 'jersey')}>
                search
            </button>
        </>
    );
};

const settle = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
    });

describe('Orders list: refetching on query param changes', () => {
    it('refetches for a filter but not for the orderId deep link', async () => {
        const fetch = vi
            .spyOn(orderService, 'fetchPaginated')
            .mockResolvedValue(buildPage());
        const user = userEvent.setup();
        renderWithProviders(
            <OrdersProvider>
                <QueryParamButtons />
            </OrdersProvider>,
            { url: '/dashboard' }
        );
        await settle();
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole('button', { name: 'add order link' })
        );
        await settle();
        expect(window.location.search).toBe('?orderId=42');
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole('button', { name: 'remove order link' })
        );
        await settle();
        expect(window.location.search).toBe('');
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'search' }));
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
        expect(fetch.mock.lastCall![0].searchTerm).toBe('jersey');
    });
});

const OrderReloader = () => {
    const {
        orders,
        selectedOrder,
        setSelectedOrderId,
        reloadOrder,
        updatePaymentInOverview,
    } = useContext(OrdersContext);
    return (
        <>
            {orders.map((row) => (
                <p key={row.id}>
                    row {row.id} {row.status}
                </p>
            ))}
            {selectedOrder && (
                <p>
                    details {selectedOrder.id} {selectedOrder.status} paid{' '}
                    {selectedOrder.amountPaid}
                </p>
            )}
            <button onClick={() => setSelectedOrderId(1)}>select 1</button>
            <button onClick={() => setSelectedOrderId(2)}>select 2</button>
            <button onClick={() => reloadOrder(1)}>reload 1</button>
            <button
                onClick={() =>
                    updatePaymentInOverview(1, {
                        payments: [],
                        amountPaid: 70,
                        amountLeftToPay: 30,
                    })
                }
            >
                pay 1
            </button>
        </>
    );
};

describe('Orders store: reloading one order', () => {
    const setup = async () => {
        const first = buildOrder({ id: 1, status: 'PRINTING', amountPaid: 10 });
        const second = buildOrder({ id: 2, status: 'DESIGN', amountPaid: 20 });
        vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
            buildPage({ data: [first, second] })
        );
        const pending: ((order: typeof first) => void)[] = [];
        const user = userEvent.setup();
        const getOrder = vi
            .spyOn(orderService, 'getOrder')
            .mockResolvedValue(first);
        renderWithProviders(
            <OrdersProvider>
                <OrderReloader />
            </OrdersProvider>
        );
        const press = (name: string) =>
            user.click(screen.getByRole('button', { name }));
        await press('select 1');
        await screen.findByText('details 1 PRINTING paid 10');
        getOrder.mockImplementation(
            () => new Promise((resolve) => pending.push(resolve))
        );
        await press('reload 1');
        const finish = (index: number, order: typeof first) =>
            act(async () => pending[index](order));
        return { first, second, press, finish };
    };

    it('lets another order be opened while the reload is running', async () => {
        const { first, second, press, finish } = await setup();

        await press('select 2');
        await finish(0, { ...first, status: 'SEWING' });
        await finish(1, second);

        expect(screen.getByText('details 2 DESIGN paid 20')).toBeVisible();
        expect(screen.getByText('row 1 SEWING')).toBeVisible();
    });

    it('does not overwrite a payment made while the reload is running', async () => {
        const { first, press, finish } = await setup();

        await press('pay 1');
        await finish(0, { ...first, status: 'SEWING' });

        expect(screen.getByText(/^details 1 .* paid 70$/)).toBeVisible();
    });
});
