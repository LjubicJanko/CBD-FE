import { screen } from '@testing-library/react';
import { useContext, useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import privateClient from '../../api/privateClient';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { privileges } from '../../util/util';
import OrderDetails from './OrderDetails.component';

const COMBINE = 'Combine extensions';

const OpenOrder = ({ id }: { id: number }) => {
    const { setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return null;
};

const renderCustomerRequest = async (granted: string[]) => {
    const order = buildOrder({ status: 'PENDING', extension: true });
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
            privileges: [...granted, privileges.ORDER_PAUSE],
            url: '/dashboard',
        }
    );
    await screen.findByRole('button', { name: 'Pause' });
};

beforeEach(() => {
    vi.spyOn(privateClient, 'get').mockResolvedValue({
        data: { late: 0, atRisk: 0 },
    });
});

describe('Combining customer requests', () => {
    it('is offered to a user who may both edit and delete orders', async () => {
        await renderCustomerRequest([
            privileges.ORDER_INFO_EDIT,
            privileges.ORDER_CANCEL,
        ]);

        expect(
            screen.getByRole('button', { name: COMBINE })
        ).toBeInTheDocument();
    });

    it.each([
        { granted: [] },
        { granted: [privileges.ORDER_INFO_EDIT] },
        { granted: [privileges.ORDER_CANCEL] },
    ])('is hidden with only $granted', async ({ granted }) => {
        await renderCustomerRequest(granted);

        expect(
            screen.queryByRole('button', { name: COMBINE })
        ).not.toBeInTheDocument();
    });
});
