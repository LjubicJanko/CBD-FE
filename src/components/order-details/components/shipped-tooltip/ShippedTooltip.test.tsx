import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { OrderStatusHistory } from '../../../../types/Order';
import { privileges } from '../../../../util/util';
import { ShippedInfoTooltip } from './ShippedTooltip.component';

const shippedRow = {
    id: 1,
    status: 'SHIPPED',
    postalService: 'bex',
    postalCode: 'RS123',
} as unknown as OrderStatusHistory;

const openShipmentInfo = async (granted: string[]) => {
    renderWithProviders(<ShippedInfoTooltip row={shippedRow} orderId={42} />, {
        privileges: granted,
    });
    await userEvent.click(screen.getByRole('button'));
    expect(await screen.findByText('RS123')).toBeInTheDocument();
};

describe('Editing shipment info', () => {
    it('is offered to a user who may ship orders', async () => {
        await openShipmentInfo([privileges.MOVE_TO_SHIPPED]);

        expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    });

    it('is hidden from a user who may only edit order details', async () => {
        await openShipmentInfo([privileges.ORDER_INFO_EDIT]);

        expect(
            screen.queryByRole('button', { name: 'Edit' })
        ).not.toBeInTheDocument();
    });
});
