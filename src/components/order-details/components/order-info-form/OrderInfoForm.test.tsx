import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../../api';
import OrdersContext from '../../../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../../../store/OrdersProvider/Orders.provider';
import { buildCustomOrder } from '../../../../test/customOrderFixtures';
import { buildOrder, buildPage } from '../../../../test/orderFixtures';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { Order } from '../../../../types/Order';
import OrderInfoForm from './OrderInfoForm.component';

const OpenOrder = ({ id }: { id: number }) => {
    const { selectedOrder, setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return selectedOrder && <OrderInfoForm />;
};

const renameOrder = async (overrides: Partial<Order>, roles: string[]) => {
    const order = buildOrder({
        printFilesUrl: 'https://files.example.com/42',
        ...overrides,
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
    return { user, update };
};

const saveButton = () => screen.getByRole('button', { name: 'Save changes' });

const renameAndSave = async (overrides: Partial<Order>, roles: string[]) => {
    const { user, update } = await renameOrder(overrides, roles);
    await user.click(saveButton());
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
                plannedEndingDate: '2026-12-10',
            });
        }
    );

    it('an admin sends the sale price', async () => {
        const payload = await renameAndSave({}, ADMIN);
        expect(payload.salePrice).toBe(200);
    });

    it('an admin sends a retyped sale price as a number', async () => {
        const { user, update } = await renameOrder({}, ADMIN);
        const salePrice = screen.getByLabelText('Sale price');
        await user.clear(salePrice);
        await user.type(salePrice, '250');
        await user.click(saveButton());

        await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
        expect(update.mock.calls[0][0].salePrice).toBe(250);
    });

    it.each([200, null])(
        'a non-admin saves without a sale price when the order has %s',
        async (salePrice) => {
            const payload = await renameAndSave({ salePrice }, MANAGER);
            expect(payload.name).toBe('Jerseys XL');
            expect(payload).not.toHaveProperty('salePrice');
        }
    );

    it('an admin cannot save without a sale price', async () => {
        const { user, update } = await renameOrder({}, ADMIN);
        expect(saveButton()).toBeEnabled();

        await user.clear(screen.getByLabelText('Sale price'));

        expect(
            await screen.findByText('Sale price is a required field.')
        ).toBeInTheDocument();
        expect(saveButton()).toBeDisabled();
        expect(update).not.toHaveBeenCalled();
    });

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

describe('Admin update leaves the customer request alone', () => {
    it('sends neither "customerOrder" nor "customOrder"', async () => {
        const payload = await renameAndSave(
            { customerOrder: true, customOrder: buildCustomOrder() },
            ADMIN
        );
        expect(payload).not.toHaveProperty('customerOrder');
        expect(payload).not.toHaveProperty('customOrder');
    });
});
