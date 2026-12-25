import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Order } from '../../types/Order';
import { Payment, UpdatePaymentsResponse } from '../../types/Payment';
import { privileges } from '../../util/util';
import OrdersList from '../orders-list/OrdersList.component';
import OrderDetails from './OrderDetails.component';

class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const EVERY_PRIVILEGE = Object.values(privileges);
const ADMIN = ['company_admin'];
const STAFF = ['manager'];

const priced: Partial<Order> = {
    legalEntity: true,
    salePrice: 7001,
    salePriceWithTax: 8001,
    priceDifference: 6001,
    amountPaid: 3001,
    amountLeftToPay: 5001,
};

const withoutPrices: Partial<Order> = {
    ...priced,
    salePrice: null,
    salePriceWithTax: null,
    priceDifference: null,
    amountLeftToPay: null,
};

const PRICE_LABELS = /Sale price|Taxed sale price|Price difference|Left to pay/;
const PRICE_VALUES = /7001|8001|6001|5001/;

const OpenOrder = ({ id }: { id: number }) => {
    const { setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return null;
};

const renderOrder = async (overrides: Partial<Order>, roles: string[]) => {
    const order = buildOrder(overrides);
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [order] })
    );
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    vi.spyOn(orderService, 'getPayments').mockResolvedValue(
        order.payments ?? []
    );
    renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
            <section aria-label="list">
                <OrdersList />
            </section>
            <section aria-label="details">
                <OrderDetails />
            </section>
        </OrdersProvider>,
        { roles, privileges: EVERY_PRIVILEGE, url: '/dashboard' }
    );
    await screen.findByRole('tablist');
};

const list = () => screen.getByRole('region', { name: 'list' });
const details = () => screen.getByRole('region', { name: 'details' });
const card = () => list().querySelector('.order-card__footer')!;

const expectNoPrices = () => {
    for (const region of [list(), details()]) {
        expect(region).not.toHaveTextContent(PRICE_LABELS);
        expect(region).not.toHaveTextContent(PRICE_VALUES);
        expect(region).not.toHaveTextContent(/null|undefined|NaN/);
    }
    expect(screen.queryByLabelText('Sale price')).not.toBeInTheDocument();
};

beforeEach(() => {
    vi.stubGlobal('ResizeObserver', NoopResizeObserver);
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe.each([
    { view: 'editable', executionStatus: 'ACTIVE' },
    { view: 'read-only', executionStatus: 'PAUSED' },
] as const)(
    'Order prices in the $view details',
    ({ view, executionStatus }) => {
        const isEditable = view === 'editable';

        it.each([
            { response: 'with prices', prices: priced },
            { response: 'without prices', prices: withoutPrices },
        ])(
            'are hidden from staff with every privilege for a response $response',
            async ({ prices }) => {
                await renderOrder({ ...prices, executionStatus }, STAFF);

                expectNoPrices();
                expect(details()).toHaveTextContent(/Paid:?3001/);
                expect(
                    screen.queryAllByLabelText('Acquisition const')
                ).toHaveLength(isEditable ? 1 : 0);
            }
        );

        it('are shown to an admin', async () => {
            await renderOrder({ ...priced, executionStatus }, ADMIN);

            if (isEditable) {
                expect(screen.getByLabelText('Sale price')).toHaveValue(7001);
            } else {
                expect(details()).toHaveTextContent('Sale price7001');
            }
            expect(details()).toHaveTextContent(/Taxed sale price:?8001/);
            expect(details()).toHaveTextContent(/Price difference:?6001/);
            expect(details()).toHaveTextContent(/Paid:?3001/);
            expect(details()).toHaveTextContent(/Left to pay:?5001/);
            expect(card()).toHaveTextContent('Left to pay:5001 RSD');
        });

        it('show an admin no taxed price when the customer is not a legal entity', async () => {
            await renderOrder(
                { ...priced, legalEntity: false, executionStatus },
                ADMIN
            );

            expect(details()).not.toHaveTextContent('Taxed sale price');
            expect(details()).toHaveTextContent(/Left to pay:?5001/);
        });
    }
);

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    id: 1,
    payer: 'Petar',
    amount: 100,
    paymentDate: '2026-12-01',
    paymentMethod: 'CASH',
    note: '',
    ...overrides,
});

const paymentsResponse = (
    amountPaid: number,
    amountLeftToPay: number | null,
    payments: Payment[]
): UpdatePaymentsResponse => ({ amountPaid, amountLeftToPay, payments });

const openTab = (name: string) =>
    userEvent.click(screen.getByRole('tab', { name }));

const paymentRow = (payer: string) =>
    screen.getByRole('rowheader', { name: payer }).closest('tr')!;

const addPayment = async () => {
    await openTab('Payments');
    await userEvent.click(screen.getByRole('button', { name: 'Add payment' }));
    await userEvent.type(screen.getByLabelText('Payer'), 'Marko');
    await userEvent.type(screen.getByLabelText('Amount'), '250');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
};

const editPayment = async () => {
    await openTab('Payments');
    const [edit] = within(paymentRow('Petar')).getAllByRole('button');
    await userEvent.click(edit);
    await userEvent.clear(screen.getByLabelText('Payer'));
    await userEvent.type(screen.getByLabelText('Payer'), 'Marko');
    await userEvent.click(screen.getByRole('button', { name: 'update' }));
};

const deletePayment = async () => {
    await openTab('Payments');
    const [, remove] = within(paymentRow('Petar')).getAllByRole('button');
    await userEvent.click(remove);
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
};

describe.each([
    {
        action: 'adding',
        method: 'addPayment',
        perform: addPayment,
        remaining: [payment(), payment({ id: 2, payer: 'Marko' })],
    },
    {
        action: 'editing',
        method: 'editPayment',
        perform: editPayment,
        remaining: [payment({ payer: 'Marko' })],
    },
    {
        action: 'deleting',
        method: 'deletePayment',
        perform: deletePayment,
        remaining: [],
    },
] as const)(
    'Order prices after $action a payment',
    ({ method, perform, remaining }) => {
        const payAs = async (
            roles: string[],
            prices: Partial<Order>,
            amountLeftToPay: number | null
        ) => {
            await renderOrder({ ...prices, payments: [payment()] }, roles);
            const save = vi
                .spyOn(orderService, method)
                .mockResolvedValue(
                    paymentsResponse(3251, amountLeftToPay, [...remaining])
                );
            await perform();
            await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
            await waitFor(() =>
                expect(
                    screen
                        .queryAllByRole('rowheader')
                        .map((payer) => payer.textContent)
                        .sort()
                ).toEqual(remaining.map(({ payer }) => payer).sort())
            );
            await openTab('Information');
        };

        it('staff see the new paid amount and still no prices', async () => {
            await payAs(STAFF, withoutPrices, null);

            expect(details()).toHaveTextContent('Paid:3251 RSD');
            expectNoPrices();
        });

        it('an admin sees the new left to pay in the details and on the card', async () => {
            await payAs(ADMIN, priced, 4751);

            expect(details()).toHaveTextContent('Paid:3251 RSD');
            expect(details()).toHaveTextContent('Left to pay:4751 RSD');
            expect(card()).toHaveTextContent('Left to pay:4751 RSD');
        });
    }
);
