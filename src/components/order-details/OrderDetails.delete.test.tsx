import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import SnackbarProvider from '../../store/SnackbarProvider';
import { blockNetwork, refuseRequests } from '../../test/blockNetwork';
import { deferred } from '../../test/deferred';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { privileges } from '../../util/util';
import OrderDetails from './OrderDetails.component';

const FAILED_TEXT = 'Could not delete the order. Please try again.';

const Probe = () => {
    const { orders, selectedOrder, setSelectedOrderId } =
        useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(42), [setSelectedOrderId]);
    return (
        <>
            <div data-testid="list">{orders.map(({ id }) => id).join()}</div>
            <div data-testid="open">{selectedOrder?.id}</div>
        </>
    );
};

const details = (
    <OrdersProvider>
        <Probe />
        <OrderDetails />
    </OrdersProvider>
);

const renderDetails = (ui = details) =>
    renderWithProviders(ui, {
        privileges: [privileges.ORDER_PAUSE, privileges.ORDER_CANCEL],
        url: '/dashboard',
    });

const openDeleteDialog = async () => {
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    return user;
};

const confirmButton = () => screen.getByRole('button', { name: 'Confirm' });

const expectOrderKept = () => {
    expect(screen.getByTestId('list')).toHaveTextContent('42');
    expect(screen.getByTestId('open')).toHaveTextContent('42');
};

const mockDelete = () => vi.spyOn(orderService, 'deleteOrder');

describe('Deleting an order from order details', () => {
    beforeEach(() => {
        blockNetwork();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
            buildPage({ data: [buildOrder()] })
        );
        vi.spyOn(orderService, 'getOrder').mockResolvedValue(buildOrder());
    });

    it('A failed delete shows a message and keeps the order', async () => {
        const remove = mockDelete().mockRejectedValue(new Error('boom'));
        const { showSnackbar } = renderDetails();
        const user = await openDeleteDialog();

        await user.click(confirmButton());

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(FAILED_TEXT, 'error')
        );
        expectOrderKept();
        expect(confirmButton()).toBeEnabled();
        await user.click(confirmButton());
        expect(remove).toHaveBeenCalledTimes(2);
    });

    it('Only one delete is sent while deleting', async () => {
        const request = deferred<never>();
        const remove = mockDelete().mockReturnValue(request.promise);
        renderDetails();
        await openDeleteDialog();

        await act(async () => {
            confirmButton().click();
            confirmButton().click();
            confirmButton().click();
        });

        expect(remove).toHaveBeenCalledTimes(1);
        expect(confirmButton()).toBeDisabled();
        await act(async () => request.reject(new Error('boom')));
        expect(confirmButton()).toBeEnabled();
    });

    it('Other confirm dialogs behave as before', async () => {
        const change = vi
            .spyOn(orderService, 'changeExecutionStatus')
            .mockReturnValue(deferred<never>().promise);
        renderDetails();
        const user = userEvent.setup();

        await user.click(await screen.findByRole('button', { name: 'Pause' }));
        await user.type(
            screen.getByRole('textbox', { name: 'Comment' }),
            'reason'
        );
        expect(confirmButton()).toBeEnabled();
        await user.click(confirmButton());

        expect(change).toHaveBeenCalledWith(42, 'PAUSED', 'reason', undefined);
    });

    it('A dialog opened while a delete is running is neither disabled nor closed', async () => {
        const request = deferred<never>();
        mockDelete().mockReturnValue(request.promise);
        renderDetails();
        const user = await openDeleteDialog();
        await user.click(confirmButton());
        await user.click(screen.getByRole('button', { name: 'Back' }));

        await user.click(screen.getByRole('button', { name: 'Pause' }));
        await user.type(
            screen.getByRole('textbox', { name: 'Comment' }),
            'reason'
        );
        expect(confirmButton()).toBeEnabled();

        await act(async () => request.reject(new Error('boom')));
        expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
            'reason'
        );
    });

    it('A successful delete works as it does now', async () => {
        mockDelete().mockResolvedValue({} as never);
        const { showSnackbar } = renderDetails();
        const user = await openDeleteDialog();

        await user.click(confirmButton());

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Successfully deleted',
                'success'
            )
        );
        expect(screen.getByTestId('list')).toBeEmptyDOMElement();
        expect(screen.getByTestId('open')).toBeEmptyDOMElement();
    });

    it.each([403, 410])(
        'A shown backend refusal is not replaced for an order delete (%s)',
        async (status) => {
            refuseRequests(status, 'Backend says no');
            renderDetails(<SnackbarProvider>{details}</SnackbarProvider>);
            const user = await openDeleteDialog();

            await user.click(confirmButton());

            expect(
                await screen.findByText('Backend says no')
            ).toBeInTheDocument();
            expect(screen.queryByText(FAILED_TEXT)).not.toBeInTheDocument();
        }
    );

    it.each([403, 410])(
        'A backend refusal without a message still shows the delete failure (%s)',
        async (status) => {
            refuseRequests(status, '');
            const { showSnackbar } = renderDetails();
            const user = await openDeleteDialog();

            await user.click(confirmButton());

            await waitFor(() =>
                expect(showSnackbar).toHaveBeenCalledWith(FAILED_TEXT, 'error')
            );
        }
    );

    it('Back during a delete does not cancel it', async () => {
        const request = deferred<never>();
        mockDelete().mockReturnValue(request.promise);
        const { showSnackbar } = renderDetails();
        const user = await openDeleteDialog();
        await user.click(confirmButton());

        await user.click(screen.getByRole('button', { name: 'Back' }));
        await act(async () => request.reject(new Error('boom')));

        expect(showSnackbar).toHaveBeenCalledWith(FAILED_TEXT, 'error');
    });
});
