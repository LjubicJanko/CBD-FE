import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../../api';
import OrdersContext from '../../../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../../../test/orderFixtures';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import ContactInfo from '../contact-info/ContactInfo.component';
import ContactInfoForm from './ContactInfoForm.component';

const ORIGINAL = {
    fullName: 'Ana Anic',
    phoneNumber: '+381 60 1234567',
    address: 'Main Street 1',
    city: 'Novi Sad',
    zipCode: '21000',
};

const CHANGED = { ...ORIGINAL, city: 'Belgrade' };

const OpenOrder = ({ id }: { id: number }) => {
    const { selectedOrder, setSelectedOrderId } = useContext(OrdersContext);
    useEffect(() => setSelectedOrderId(id), [id, setSelectedOrderId]);
    return (
        selectedOrder && (
            <>
                <h2>{selectedOrder.name}</h2>
                <ContactInfo contactInfo={selectedOrder.contactInfo} />
                <ContactInfoForm
                    initialContactInfo={selectedOrder.contactInfo}
                />
            </>
        )
    );
};

const openContactForm = async ({ superadmin = false } = {}) => {
    const order = buildOrder({ contactInfo: ORIGINAL });
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(buildPage());
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
    const edit = vi.spyOn(orderService, 'editContactInfo');
    const user = userEvent.setup();
    const { showSnackbar } = renderWithProviders(
        <OrdersProvider>
            <OpenOrder id={order.id} />
        </OrdersProvider>,
        { roles: ['company_admin'], superadmin }
    );
    const city = await screen.findByLabelText('City');

    const submitNewCity = async () => {
        await user.clear(city);
        await user.type(city, CHANGED.city);
        await user.click(screen.getByRole('button', { name: 'Edit' }));
    };

    return { order, edit, showSnackbar, city, submitNewCity };
};

describe('Order contact edit rules (dashboard): contact form', () => {
    it('A successful edit', async () => {
        const { order, edit, showSnackbar, city, submitNewCity } =
            await openContactForm();
        edit.mockResolvedValue({
            ...order,
            name: 'Not merged',
            contactInfo: { ...CHANGED, fullName: 'Ana Anic Saved' },
        });

        await submitNewCity();

        expect(await screen.findByText('Ana Anic Saved')).toBeInTheDocument();
        expect(edit).toHaveBeenCalledTimes(1);
        expect(edit).toHaveBeenCalledWith(42, CHANGED);
        expect(screen.getByRole('heading')).toHaveTextContent('Jerseys');
        expect(showSnackbar).toHaveBeenCalledWith(
            'Contact info updated',
            'success'
        );
        expect(city).toHaveValue(CHANGED.city);
        expect(screen.getByRole('button', { name: 'Edit' })).toBeDisabled();
    });

    it('The edit does not depend on a tenant slug', async () => {
        const { order, edit, submitNewCity } = await openContactForm({
            superadmin: true,
        });
        edit.mockResolvedValue({ ...order, contactInfo: CHANGED });

        await submitNewCity();

        await waitFor(() => expect(edit).toHaveBeenCalledTimes(1));
        expect(edit).toHaveBeenCalledWith(42, CHANGED);
    });

    it('A failed edit keeps the entered values', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { edit, showSnackbar, city, submitNewCity } =
            await openContactForm();
        edit.mockRejectedValue(new Error('request failed'));

        await submitNewCity();

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Failed to update contact info',
                'error'
            )
        );
        expect(city).toHaveValue(CHANGED.city);
        expect(screen.getByRole('button', { name: 'Edit' })).toBeEnabled();
    });
});
