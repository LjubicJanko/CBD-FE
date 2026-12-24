import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { notificationService } from '../../../../api';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { NotificationPreference } from '../../../../types/Notification';
import NotificationPreferences from './NotificationPreferences.component';

const bothOn: NotificationPreference[] = [
    { type: 'STATUS_CHANGED', enabled: true },
    { type: 'EXECUTION_STATUS_CHANGED', enabled: true },
];

describe('Order change notifications: preferences', () => {
    it('Preferences on the profile page', async () => {
        vi.spyOn(notificationService, 'getPreferences').mockResolvedValue(
            bothOn
        );
        const update = vi
            .spyOn(notificationService, 'updatePreferences')
            .mockImplementation(async (list) => list);
        const { showSnackbar } = renderWithProviders(
            <NotificationPreferences />
        );

        const user = userEvent.setup();
        await user.click(await screen.findByLabelText('Status changes'));

        expect(update).toHaveBeenCalledWith([
            { type: 'STATUS_CHANGED', enabled: false },
            { type: 'EXECUTION_STATUS_CHANGED', enabled: true },
        ]);
        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Notification settings saved',
                'success'
            )
        );
        expect(screen.getByLabelText('Status changes')).not.toBeChecked();
    });

    it('Failed preference save reverts the switch', async () => {
        vi.spyOn(notificationService, 'getPreferences').mockResolvedValue(
            bothOn
        );
        vi.spyOn(notificationService, 'updatePreferences').mockRejectedValue(
            new Error('boom')
        );
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { showSnackbar } = renderWithProviders(
            <NotificationPreferences />
        );

        const user = userEvent.setup();
        await user.click(await screen.findByLabelText('Status changes'));

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                expect.any(String),
                'error'
            )
        );
        expect(screen.getByLabelText('Status changes')).toBeChecked();
    });

    it('Switches are disabled while a save is in flight', async () => {
        vi.spyOn(notificationService, 'getPreferences').mockResolvedValue(
            bothOn
        );
        let resolve: (list: NotificationPreference[]) => void = () => {};
        const update = vi
            .spyOn(notificationService, 'updatePreferences')
            .mockImplementation(
                () =>
                    new Promise<NotificationPreference[]>((r) => (resolve = r))
            );
        renderWithProviders(<NotificationPreferences />);

        const user = userEvent.setup();
        await user.click(await screen.findByLabelText('Status changes'));
        expect(screen.getByLabelText('Status changes')).toBeDisabled();
        expect(
            screen.getByLabelText('Pausing, canceling, archiving and restoring')
        ).toBeDisabled();
        expect(update).toHaveBeenCalledTimes(1);

        resolve([
            { type: 'STATUS_CHANGED', enabled: false },
            { type: 'EXECUTION_STATUS_CHANGED', enabled: true },
        ]);
        await waitFor(() =>
            expect(screen.getByLabelText('Status changes')).toBeEnabled()
        );
    });

    it('No preferences section without receivable types', async () => {
        const get = vi
            .spyOn(notificationService, 'getPreferences')
            .mockResolvedValue([]);
        const { container } = renderWithProviders(<NotificationPreferences />);
        await waitFor(() => expect(get).toHaveBeenCalled());
        expect(container.querySelector('#notification-preferences')).toBeNull();
        expect(screen.queryByText('Notifications')).toBeNull();
    });

    it('Deadline types get their own switches', async () => {
        vi.spyOn(notificationService, 'getPreferences').mockResolvedValue([
            { type: 'ORDER_AT_RISK', enabled: true },
            { type: 'ORDER_LATE', enabled: true },
        ]);
        const update = vi
            .spyOn(notificationService, 'updatePreferences')
            .mockImplementation(async (list) => list);
        renderWithProviders(<NotificationPreferences />);

        expect(await screen.findByLabelText('Orders due soon')).toBeChecked();
        await userEvent.setup().click(screen.getByLabelText('Late orders'));

        expect(update).toHaveBeenCalledWith([
            { type: 'ORDER_AT_RISK', enabled: true },
            { type: 'ORDER_LATE', enabled: false },
        ]);
    });
});
