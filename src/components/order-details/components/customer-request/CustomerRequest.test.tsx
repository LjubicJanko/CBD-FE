import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../../api';
import privateClient from '../../../../api/privateClient';
import { buildCustomOrder } from '../../../../test/customOrderFixtures';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import CustomerRequest from './CustomerRequest.component';

const renderTab = () =>
    renderWithProviders(
        <CustomerRequest
            orderId={5}
            trackingId="ABCD1234"
            name="Falcons"
            customOrder={buildCustomOrder({
                designType: 'CUSTOM',
                designBrief: 'Blue waves',
                hasReference: true,
            })}
        />
    );

describe('Customer request tab', () => {
    it('shows the request and downloads files with authentication', async () => {
        const get = vi
            .spyOn(privateClient, 'get')
            .mockResolvedValue({ data: new Blob(['x']) });
        URL.createObjectURL = vi.fn(() => 'blob:file');
        URL.revokeObjectURL = vi.fn();
        const click = vi
            .spyOn(HTMLAnchorElement.prototype, 'click')
            .mockImplementation(() => {});
        const user = userEvent.setup();
        renderTab();

        expect(screen.getByText('Blue waves')).toBeInTheDocument();
        expect(screen.getByText('Full kit')).toBeInTheDocument();
        expect(screen.getByText('Total pieces: 1')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Download logo' }));
        await user.click(
            screen.getByRole('button', { name: 'Download reference' })
        );
        expect(get.mock.calls.map(([url]) => url)).toEqual([
            '/orders/5/files/LOGO',
            '/orders/5/files/REFERENCE',
        ]);
        expect(click).toHaveBeenCalledTimes(2);
    });

    it('reports a failed download in a snackbar', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(orderService, 'downloadOrderFile').mockRejectedValue(
            new Error('boom')
        );
        const user = userEvent.setup();
        const { showSnackbar } = renderTab();
        await user.click(screen.getByRole('button', { name: 'Download logo' }));
        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'The file could not be downloaded.',
                'error'
            )
        );
    });
});
