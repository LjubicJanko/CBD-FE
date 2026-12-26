import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosResponse } from 'axios';
import { useContext, useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../../public/locales/en/translation.json';
import rs from '../../../../public/locales/rs/translation.json';
import { orderService } from '../../../api';
import privateClient from '../../../api/privateClient';
import OrdersContext from '../../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../../test/orderFixtures';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { Order } from '../../../types/Order';
import StatusChangeModal from './StatusChangeModal.component';

const httpError = (status: number) =>
    new AxiosError('failed', undefined, undefined, undefined, {
        status,
    } as AxiosResponse);

const Dashboard = () => {
    const { orders, selectedOrder, setSelectedOrderId } =
        useContext(OrdersContext);
    const [isOpen, setIsOpen] = useState(true);
    useEffect(() => setSelectedOrderId(42), [setSelectedOrderId]);
    return (
        <>
            <ul>
                {orders.map((row) => (
                    <li key={row.id}>row {row.status}</li>
                ))}
            </ul>
            {selectedOrder && <p>details {selectedOrder.status}</p>}
            {selectedOrder && isOpen && (
                <StatusChangeModal
                    orderId={42}
                    currentStatus={selectedOrder.status}
                    isOpen
                    onClose={() => setIsOpen(false)}
                />
            )}
        </>
    );
};

const submitName = { name: /^Move to/ };

const submitButton = () => screen.getByRole('button', submitName);

const querySubmitButton = () => screen.queryByRole('button', submitName);

const queryCloseButton = () => screen.queryByRole('button', { name: '×' });

const openDialog = async (overrides: Partial<Order> = {}) => {
    const order = buildOrder({ status: 'PRINTING', ...overrides });
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [order] })
    );
    const getOrder = vi
        .spyOn(orderService, 'getOrder')
        .mockResolvedValue(order);
    const result = renderWithProviders(
        <OrdersProvider>
            <Dashboard />
        </OrdersProvider>
    );
    await screen.findByText(`row ${order.status}`);
    await screen.findByText(`details ${order.status}`);
    getOrder.mockClear();
    return { ...result, order, getOrder, user: userEvent.setup() };
};

const pendingPost = () => {
    let resolve!: (value: unknown) => void;
    let reject!: (error: unknown) => void;
    const post = vi.spyOn(privateClient, 'post').mockReturnValue(
        new Promise((res, rej) => {
            resolve = res;
            reject = rej;
        })
    );
    return {
        post,
        resolve: (data: unknown) => act(async () => resolve({ data })),
        reject: (error: unknown) => act(async () => reject(error)),
    };
};

const settle = () =>
    act(async () => {
        await new Promise((r) => setTimeout(r, 30));
    });

describe('Status change dialog', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('sends the stage that was shown', async () => {
        const { user } = await openDialog();
        const { post } = pendingPost();

        await user.click(submitButton());

        await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
        expect(post).toHaveBeenCalledWith(
            '/orders/changeStatus/42',
            expect.objectContaining({ expectedStatus: 'PRINTING' })
        );
    });

    it('disables the button while sending', async () => {
        const { user } = await openDialog();
        pendingPost();

        await user.click(submitButton());
        await settle();

        expect(submitButton()).toBeDisabled();
    });

    it('sends one request for two clicks in the same tick', async () => {
        await openDialog();
        const { post } = pendingPost();

        act(() => {
            submitButton().click();
            submitButton().click();
        });
        await settle();

        expect(post).toHaveBeenCalledTimes(1);
        expect(submitButton()).toBeDisabled();
    });

    it('cannot be closed while sending', async () => {
        const { user } = await openDialog();
        pendingPost();
        expect(queryCloseButton()).toBeVisible();

        await user.click(submitButton());
        await settle();

        expect(queryCloseButton()).not.toBeInTheDocument();
    });

    it('closes and shows the returned stage on success', async () => {
        const { user, order } = await openDialog();
        const { resolve } = pendingPost();

        await user.click(submitButton());
        await settle();
        await resolve({ ...order, status: 'SEWING' });

        expect(querySubmitButton()).not.toBeInTheDocument();
        expect(screen.getByText('details SEWING')).toBeInTheDocument();
        expect(screen.getByText('row SEWING')).toBeInTheDocument();
    });

    it('closes, explains and reloads the order when it was already moved', async () => {
        const { user, order, getOrder, showSnackbar } = await openDialog();
        const { reject } = pendingPost();
        getOrder.mockResolvedValue({ ...order, status: 'SEWING' });

        await user.click(submitButton());
        await settle();
        await reject(httpError(409));

        expect(querySubmitButton()).not.toBeInTheDocument();
        expect(showSnackbar.mock.calls).toEqual([
            [en['status-change-conflict'], 'error'],
        ]);
        expect(getOrder).toHaveBeenCalledWith(42);
        expect(screen.getByText('details SEWING')).toBeInTheDocument();
        expect(screen.getByText('row SEWING')).toBeInTheDocument();
    });

    it('explains the conflict without waiting for the reload', async () => {
        const { user, getOrder, showSnackbar } = await openDialog();
        const { reject } = pendingPost();
        getOrder.mockReturnValue(new Promise(() => {}));

        await user.click(submitButton());
        await settle();
        await reject(httpError(409));

        expect(showSnackbar.mock.calls).toEqual([
            [en['status-change-conflict'], 'error'],
        ]);
    });

    it('still explains the conflict when reloading fails', async () => {
        const { user, getOrder, showSnackbar } = await openDialog();
        const { reject } = pendingPost();
        getOrder.mockRejectedValue(httpError(500));

        await user.click(submitButton());
        await settle();
        await reject(httpError(409));

        expect(querySubmitButton()).not.toBeInTheDocument();
        expect(showSnackbar.mock.calls).toEqual([
            [en['status-change-conflict'], 'error'],
        ]);
        expect(screen.getByText('details PRINTING')).toBeInTheDocument();
    });

    it.each([
        ['a server error', httpError(500)],
        ['no response', new AxiosError('Network Error')],
    ])(
        'keeps the typed comment and allows a retry after %s',
        async (_, error) => {
            const { user, getOrder, showSnackbar } = await openDialog();
            const { post, reject } = pendingPost();
            const comment = screen.getByRole('textbox', { name: en.comment });

            await user.type(comment, 'done');
            await user.click(submitButton());
            await settle();
            await reject(error);

            expect(comment).toHaveValue('done');
            expect(showSnackbar.mock.calls).toEqual([
                [en['status-change-failed'], 'error'],
            ]);
            expect(getOrder).not.toHaveBeenCalled();
            expect(submitButton()).toBeEnabled();
            expect(queryCloseButton()).toBeInTheDocument();

            await user.click(submitButton());
            await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
        }
    );

    it('sends nothing while required fields are empty', async () => {
        const { user } = await openDialog({ status: 'SHIP_READY' });
        const { post } = pendingPost();

        await user.click(submitButton());
        await settle();

        expect(post).not.toHaveBeenCalled();
    });

    it.each([
        [
            'en',
            en,
            'This order has already been moved to another stage. Check its current stage before moving it again.',
        ],
        [
            'rs',
            rs,
            'Porudžbina je već prebačena na drugi korak. Proverite trenutni korak pre sledećeg prebacivanja.',
        ],
    ])('has the conflict message in %s', (_, locale, text) => {
        expect(locale['status-change-conflict']).toBe(text);
    });
});
