import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../../api';
import { buildOrder } from '../../../test/orderFixtures';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { ContactInfoData } from '../../../types/Order';
import CombineExtensionsModal from './CombineExtensionsModal.component';

const first: ContactInfoData = {
    fullName: 'Petar Petrovic',
    phoneNumber: '0601234567',
    address: 'Bulevar 1',
    zipCode: '21000',
    city: 'Novi Sad',
};
const second: ContactInfoData = {
    fullName: 'Marko Markovic',
    phoneNumber: '0657654321',
    address: 'Glavna 2',
    zipCode: '11000',
    city: 'Beograd',
};
const request = { status: 'PENDING', extension: true } as const;
const current = buildOrder({ ...request, id: 1, contactInfo: first });
const other = buildOrder({
    ...request,
    id: 2,
    trackingId: 'TRACK-2',
    contactInfo: second,
});

const openCombineStep = async () => {
    vi.spyOn(orderService, 'getAll').mockResolvedValue([current, other]);
    const combine = vi
        .spyOn(orderService, 'combineExtensions')
        .mockResolvedValue(buildOrder({ id: 3 }));
    const user = userEvent.setup();
    renderWithProviders(
        <CombineExtensionsModal
            isOpen
            onClose={() => {}}
            currentOrder={current}
        />,
        { roles: ['company_admin'] }
    );
    await user.click(await screen.findByText('TRACK-2'));
    return { user, combine };
};

const submit = () => screen.getByRole('button', { name: 'Combine' });

describe('Combining two customer requests', () => {
    it('shows both contacts and sends the chosen one with an edited field', async () => {
        const { user, combine } = await openCombineStep();
        for (const value of [
            ...Object.values(first),
            ...Object.values(second),
        ]) {
            expect(screen.getByText(value)).toBeInTheDocument();
        }

        await user.click(screen.getAllByRole('button', { name: 'Use all' })[1]);
        await user.clear(screen.getByDisplayValue(second.address));
        await user.type(screen.getByLabelText('Address'), 'Nova 3');
        await user.click(submit());

        expect(combine).toHaveBeenCalledWith(
            expect.objectContaining({
                extensionIds: [1, 2],
                contactInfo: { ...second, address: 'Nova 3' },
            })
        );
    });

    it.each(Object.entries(first))(
        'cannot be submitted while %s is blank',
        async (_field, value) => {
            const { user } = await openCombineStep();
            await user.click(
                screen.getAllByRole('button', { name: 'Use all' })[0]
            );
            expect(submit()).toBeEnabled();

            const input = screen.getByDisplayValue(value);
            await user.clear(input);
            expect(submit()).toBeDisabled();
            await user.type(input, '   ');
            expect(submit()).toBeDisabled();
        }
    );
});
