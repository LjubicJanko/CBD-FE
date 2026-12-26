import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import SnackbarProvider from '../../store/SnackbarProvider';
import { blockNetwork, refuseRequests } from '../../test/blockNetwork';
import { deferred } from '../../test/deferred';
import { renderWithProviders } from '../../test/renderWithProviders';
import CreateOrderPage from './CreateOrder.page';

describe('Active orders management: create order default date', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('The default date is two weeks from the day the page opens', () => {
        vi.setSystemTime(new Date('2026-12-06T10:00:00'));

        renderWithProviders(<CreateOrderPage />);

        expect(screen.getByLabelText('Expected')).toHaveValue('20.12.2026');
    });
});

const field = (name: string) =>
    document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;

const submitButton = () => screen.getByRole('button', { name: 'Create' });

const fillForm = async ({ salePrice = '200' } = {}) => {
    const user = userEvent.setup();
    await user.type(field('name'), 'Jerseys');
    await user.type(field('description'), 'Team jerseys');
    await user.type(field('acquisitionCost'), '100');
    await user.type(field('salePrice'), salePrice);
    await user.tab();
    return user;
};

const clickRepeatedly = () =>
    act(async () => {
        submitButton().click();
        submitButton().click();
        submitButton().click();
    });

const submitForm = () =>
    act(async () => {
        fireEvent.submit(field('name').closest('form')!);
    });

describe('Creating an order from the create order page', () => {
    beforeEach(() => {
        blockNetwork();
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    it('Several quick submits by clicking create one order', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockReturnValue(deferred<never>().promise);
        renderWithProviders(<CreateOrderPage />);
        await fillForm();

        await clickRepeatedly();

        expect(create).toHaveBeenCalledTimes(1);
    });

    it('Several quick submits by pressing Enter create one order', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockReturnValue(deferred<never>().promise);
        renderWithProviders(<CreateOrderPage />);
        const user = await fillForm();

        await user.click(field('salePrice'));
        await user.keyboard('{Enter}{Enter}{Enter}');

        expect(create).toHaveBeenCalledTimes(1);
    });

    it.each([
        { roles: ['company_admin'], sendsInternalFlag: true },
        { roles: [], sendsInternalFlag: false },
    ])(
        'Only an admin sends the internal note flag ($roles)',
        async ({ roles, sendsInternalFlag }) => {
            const create = vi
                .spyOn(orderService, 'createOrder')
                .mockResolvedValue({});
            renderWithProviders(<CreateOrderPage />, { roles });
            const user = await fillForm();

            await user.click(submitButton());

            await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
            expect('internalNote' in create.mock.calls[0][0]).toBe(
                sendsInternalFlag
            );
        }
    );

    it('The submit button is disabled while saving', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockReturnValue(deferred<never>().promise);
        renderWithProviders(<CreateOrderPage />);
        const user = await fillForm();

        await user.click(submitButton());

        expect(submitButton()).toBeDisabled();
        await submitForm();
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('Submitting stays blocked after success', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockResolvedValue({});
        const { showSnackbar } = renderWithProviders(<CreateOrderPage />);
        const user = await fillForm();

        await user.click(submitButton());
        await waitFor(() => expect(showSnackbar).toHaveBeenCalled());
        await submitForm();

        expect(submitButton()).toBeDisabled();
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('A failed save keeps the values and allows a retry', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockRejectedValue(new Error('boom'));
        renderWithProviders(<CreateOrderPage />);
        const user = await fillForm();

        await user.click(submitButton());

        await waitFor(() => expect(submitButton()).toBeEnabled());
        expect(field('name')).toHaveValue('Jerseys');
        expect(field('description')).toHaveValue('Team jerseys');
        expect(field('acquisitionCost')).toHaveValue(100);
        expect(field('salePrice')).toHaveValue(200);
        await user.click(submitButton());
        expect(create).toHaveBeenCalledTimes(2);
    });

    it('A failed create on the create page shows a message', async () => {
        vi.spyOn(orderService, 'createOrder').mockRejectedValue(
            new Error('boom')
        );
        const { showSnackbar } = renderWithProviders(<CreateOrderPage />);
        const user = await fillForm();

        await user.click(submitButton());

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Could not create the order. Please try again.',
                'error'
            )
        );
    });

    it.each([403, 410])(
        'A shown backend refusal is not replaced for an order create (%s)',
        async (status) => {
            refuseRequests(status, 'Backend says no');
            renderWithProviders(
                <SnackbarProvider>
                    <CreateOrderPage />
                </SnackbarProvider>
            );
            const user = await fillForm();

            await user.click(submitButton());

            expect(
                await screen.findByText('Backend says no')
            ).toBeInTheDocument();
            expect(
                screen.queryByText(
                    'Could not create the order. Please try again.'
                )
            ).not.toBeInTheDocument();
        }
    );

    it.each([403, 410])(
        'A backend refusal without a message still shows the create failure (%s)',
        async (status) => {
            refuseRequests(status, '');
            const { showSnackbar } = renderWithProviders(<CreateOrderPage />);
            const user = await fillForm();

            await user.click(submitButton());

            await waitFor(() =>
                expect(showSnackbar).toHaveBeenCalledWith(
                    'Could not create the order. Please try again.',
                    'error'
                )
            );
        }
    );

    it('An invalid form sends nothing and does not get stuck', async () => {
        const create = vi
            .spyOn(orderService, 'createOrder')
            .mockReturnValue(deferred<never>().promise);
        renderWithProviders(<CreateOrderPage />);
        const user = await fillForm({ salePrice: '-5' });

        await submitForm();
        expect(create).not.toHaveBeenCalled();

        await user.clear(field('salePrice'));
        await user.type(field('salePrice'), '200');
        await user.tab();
        await user.click(submitButton());
        expect(create).toHaveBeenCalledTimes(1);
    });
});
