import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService, publicTenantService } from '../../api';
import { blockNetwork } from '../../test/blockNetwork';
import { deferred } from '../../test/deferred';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Feature } from '../../util/features';
import OrderExtensionPage from './OrderExtension.page';

vi.mock('react-router-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-router-dom')>()),
    useNavigate: () => () => {},
}));

const VALUES = {
    orderName: 'Jerseys',
    orderDescription: 'Team jerseys',
    fullName: 'Marko Markovic',
    phoneNumber: '0601234567',
    address: 'Main 1',
    city: 'Nis',
    zipCode: '18000',
};

const field = (name: string) =>
    document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;

const submitButton = () => screen.getByRole('button', { name: 'Create' });

let renderResult: ReturnType<typeof renderWithProviders>;

const renderForm = async (values = VALUES) => {
    renderResult = renderWithProviders(
        <Routes>
            <Route
                path="/order-extension/:tenantSlug"
                element={<OrderExtensionPage />}
            />
        </Routes>,
        { url: '/order-extension/acme' }
    );
    await screen.findByRole('button', { name: 'Create' });
    const user = userEvent.setup();
    for (const [name, value] of Object.entries(values)) {
        await user.type(field(name), value);
    }
    return user;
};

const submitForm = () =>
    act(async () => {
        fireEvent.submit(field('orderName').closest('form')!);
    });

const mockCreate = () => vi.spyOn(orderService, 'createOrderExtension');

describe('Creating an order from the public order form', () => {
    beforeEach(() => {
        blockNetwork();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Acme',
            features: [Feature.ORDER_EXTENSION],
        } as never);
    });

    it('Several quick submits by clicking create one order', async () => {
        const create = mockCreate().mockReturnValue(deferred<never>().promise);
        await renderForm();

        await act(async () => {
            submitButton().click();
            submitButton().click();
            submitButton().click();
        });

        expect(create).toHaveBeenCalledTimes(1);
    });

    it('Several quick submits by pressing Enter create one order', async () => {
        const create = mockCreate().mockReturnValue(deferred<never>().promise);
        const user = await renderForm();

        await user.click(field('zipCode'));
        await user.keyboard('{Enter}{Enter}{Enter}');

        expect(create).toHaveBeenCalledTimes(1);
    });

    it('The submit button is disabled while saving', async () => {
        const create = mockCreate().mockReturnValue(deferred<never>().promise);
        const user = await renderForm();

        await user.click(submitButton());

        expect(submitButton()).toBeDisabled();
        await submitForm();
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('Submitting stays blocked after success', async () => {
        const create = mockCreate().mockResolvedValue({ trackingId: 'T-1' });
        const user = await renderForm();

        await user.click(submitButton());
        await waitFor(() =>
            expect(renderResult.showSnackbar).toHaveBeenCalled()
        );
        await submitForm();

        expect(submitButton()).toBeDisabled();
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('A failed save keeps the values and allows a retry', async () => {
        const create = mockCreate().mockRejectedValue(new Error('boom'));
        const user = await renderForm();

        await user.click(submitButton());

        await waitFor(() => expect(submitButton()).toBeEnabled());
        for (const [name, value] of Object.entries(VALUES)) {
            expect(field(name)).toHaveValue(value);
        }
        await user.click(submitButton());
        expect(create).toHaveBeenCalledTimes(2);
    });

    it('A failed request on the public order form keeps its existing message', async () => {
        mockCreate().mockRejectedValue(new Error('boom'));
        const user = await renderForm();

        await user.click(submitButton());

        await waitFor(() =>
            expect(renderResult.showSnackbar).toHaveBeenCalledWith(
                'Failed to create extension request',
                'error'
            )
        );
        expect(renderResult.showSnackbar).toHaveBeenCalledTimes(1);
    });

    it('An invalid form sends nothing and does not get stuck', async () => {
        const create = mockCreate().mockReturnValue(deferred<never>().promise);
        const user = await renderForm({ ...VALUES, zipCode: '1' });

        await submitForm();
        expect(create).not.toHaveBeenCalled();

        await user.type(field('zipCode'), '8000');
        await user.click(submitButton());
        expect(create).toHaveBeenCalledTimes(1);
    });
});
