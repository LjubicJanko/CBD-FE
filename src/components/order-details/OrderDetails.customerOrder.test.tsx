import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../public/locales/en/translation.json';
import { orderService } from '../../api';
import privateClient from '../../api/privateClient';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildCustomOrder } from '../../test/customOrderFixtures';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Order } from '../../types/Order';
import { privileges } from '../../util/util';
import OrderDetails from './OrderDetails.component';

const OpenOrder = ({ id }: { id: number }) => {
    const { setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return null;
};

const open = async (roles: string[], changes: Partial<Order> = {}) => {
    const order = buildOrder({
        status: 'PENDING',
        customerOrder: true,
        customOrder: buildCustomOrder(),
        ...changes,
    });
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [order] })
    );
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
            <OrderDetails />
        </OrdersProvider>,
        {
            roles,
            privileges: [
                privileges.ORDER_CANCEL,
                privileges.MOVE_TO_PRINT_READY,
            ],
            url: '/dashboard',
        }
    );
    await screen.findByText('Information');
    return userEvent.setup();
};

const move = () => screen.queryByRole('button', { name: /Move to next state/ });

beforeEach(() => {
    vi.spyOn(privateClient, 'get').mockResolvedValue({
        data: { late: 0, atRisk: 0 },
    });
});

describe('Admin approves into Design', () => {
    it('targets Design with no print files field', async () => {
        const user = await open(['company_admin']);
        await user.click(move()!);

        expect(
            screen.getByRole('button', { name: `Move to '${en.DESIGN}'` })
        ).toBeInTheDocument();
        expect(screen.queryByLabelText('Print files link')).toBeNull();
        expect(document.querySelector('[name="printFilesUrl"]')).toBeNull();
    });

    it('gives a non-admin no such action', async () => {
        await open(['manager']);
        expect(move()).toBeNull();
    });

    it('still moves an extension order in Pending to Print ready', async () => {
        const user = await open(['manager'], {
            customerOrder: false,
            customOrder: null,
            extension: true,
        });
        await user.click(move()!);
        expect(
            screen.getByRole('button', { name: `Move to '${en.PRINT_READY}'` })
        ).toBeInTheDocument();
    });

    it('cannot move without an expected date', async () => {
        await open(['company_admin'], { plannedEndingDate: null });
        expect(move()).toBeNull();
    });

    it('offers the existing Cancel action to refuse', async () => {
        const cancel = vi
            .spyOn(orderService, 'changeExecutionStatus')
            .mockResolvedValue(buildOrder({ executionStatus: 'CANCELED' }));
        vi.spyOn(orderService, 'fetchPaginated');
        const user = await open(['company_admin']);
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        await user.type(screen.getByLabelText('Comment'), 'Spam');
        await user.click(screen.getByRole('button', { name: 'Confirm' }));
        expect(cancel).toHaveBeenCalledWith(42, 'CANCELED', 'Spam', undefined);
    });
});

describe('Customer request tab visibility', () => {
    it('is shown for a customer order and contact info stays admin only', async () => {
        await open(['manager']);
        expect(
            screen.getByRole('tab', { name: 'Customer request' })
        ).toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: 'Contact info' })).toBeNull();
    });
});
