import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../../api';
import OrdersContext from '../../../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../../../test/orderFixtures';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { Order } from '../../../../types/Order';
import OrderInfoForm from './OrderInfoForm.component';

const OpenOrder = ({ id }: { id: number }) => {
    const { selectedOrder, setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return selectedOrder && <OrderInfoForm />;
};

const renameAndSave = async (overrides: Partial<Order>, roles: string[]) => {
    const order = buildOrder({
        printFilesUrl: 'https://files.example.com/42',
        ...overrides,
    });
    vi.spyOn(orderService, 'getDeadlineCounts').mockResolvedValue({
        late: 0,
        atRisk: 0,
    });
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(buildPage());
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    const update = vi
        .spyOn(orderService, 'updateOrder')
        .mockResolvedValue(order);
    const user = userEvent.setup();
    renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
        </OrdersProvider>,
        { roles }
    );
    await user.type(await screen.findByLabelText('Order name'), ' XL');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    return update.mock.calls[0][0];
};

const ADMIN = ['company_admin'];
const MANAGER = ['manager'];

describe('Order info form: update payload', () => {
    it.each([
        ['an admin', ADMIN],
        ['a non-admin', MANAGER],
    ])(
        'saved by %s never carries the print files link',
        async (_who, roles) => {
            const payload = await renameAndSave({}, roles);
            expect(payload).not.toHaveProperty('printFilesUrl');
            expect(payload).toMatchObject({
                id: 42,
                name: 'Jerseys XL',
                acquisitionCost: 100,
                salePrice: 200,
                plannedEndingDate: '2026-12-10',
            });
        }
    );

    it('an admin sends the note and whether it is internal', async () => {
        expect(
            await renameAndSave({ note: 'Rush', internalNote: true }, ADMIN)
        ).toMatchObject({ note: 'Rush', internalNote: true });
    });

    it('an admin sends an empty, public note when the order has none', async () => {
        expect(
            await renameAndSave({ note: null, internalNote: null }, ADMIN)
        ).toMatchObject({ note: '', internalNote: false });
    });

    it('a non-admin sends a visible note without the internal flag', async () => {
        const payload = await renameAndSave(
            { note: 'Rush', internalNote: false },
            MANAGER
        );
        expect(payload.note).toBe('Rush');
        expect(payload).not.toHaveProperty('internalNote');
    });

    it('a non-admin sends no note fields when the note is hidden', async () => {
        const payload = await renameAndSave(
            { note: null, internalNote: null },
            MANAGER
        );
        expect(payload).not.toHaveProperty('note');
        expect(payload).not.toHaveProperty('internalNote');
    });
});
