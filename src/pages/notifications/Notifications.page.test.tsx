import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { notificationService } from '../../api';
import {
    buildNotification,
    buildNotificationPage,
} from '../../test/notificationFixtures';
import NotificationsProvider from '../../store/NotificationsProvider';
import { renderWithProviders } from '../../test/renderWithProviders';
import NotificationsPage from './Notifications.page';

describe('Order change notifications: page', () => {
    it('Notifications page with unread filter and paging', async () => {
        const getNotifications = vi
            .spyOn(notificationService, 'getNotifications')
            .mockResolvedValue(
                buildNotificationPage([buildNotification()], {
                    total: 3,
                    totalElements: 45,
                })
            );
        renderWithProviders(<NotificationsPage />, { url: '/notifications' });
        await screen.findByTestId('notification-1');
        expect(getNotifications).toHaveBeenLastCalledWith(0, 20, false);

        const user = userEvent.setup();
        await user.click(screen.getByLabelText('Unread only'));
        await waitFor(() =>
            expect(getNotifications).toHaveBeenLastCalledWith(0, 20, true)
        );

        expect(await screen.findByRole('navigation')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));
        await waitFor(() =>
            expect(getNotifications).toHaveBeenLastCalledWith(1, 20, true)
        );
    });

    it('A failed action re-syncs the unread count', async () => {
        vi.spyOn(notificationService, 'getNotifications').mockResolvedValue(
            buildNotificationPage([buildNotification()])
        );
        const getUnreadCount = vi
            .spyOn(notificationService, 'getUnreadCount')
            .mockResolvedValue({ count: 1 });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(notificationService, 'deleteNotification').mockRejectedValue(
            new Error('boom')
        );
        const { showSnackbar } = renderWithProviders(
            <NotificationsProvider>
                <NotificationsPage />
            </NotificationsProvider>,
            { url: '/notifications' }
        );
        await screen.findByTestId('notification-1');
        await waitFor(() => expect(getUnreadCount).toHaveBeenCalledTimes(1));

        await userEvent
            .setup()
            .click(screen.getByRole('button', { name: 'Delete' }));

        await waitFor(() => expect(showSnackbar).toHaveBeenCalled());
        await waitFor(() => expect(getUnreadCount).toHaveBeenCalledTimes(2));
    });

    it('Deleting the last item on a later page steps back and re-syncs the pager', async () => {
        const getNotifications = vi
            .spyOn(notificationService, 'getNotifications')
            .mockImplementation(async (page) =>
                page === 1
                    ? buildNotificationPage([buildNotification()], {
                          total: 2,
                      })
                    : buildNotificationPage([buildNotification({ id: 2 })], {
                          total: 2,
                      })
            );
        vi.spyOn(notificationService, 'deleteNotification').mockResolvedValue(
            undefined as never
        );
        renderWithProviders(
            <NotificationsProvider>
                <NotificationsPage />
            </NotificationsProvider>,
            { url: '/notifications' }
        );
        const user = userEvent.setup();
        await screen.findByTestId('notification-2');
        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));
        await screen.findByTestId('notification-1');

        getNotifications.mockImplementation(async (page) =>
            page === 1
                ? buildNotificationPage([], { total: 1 })
                : buildNotificationPage([buildNotification({ id: 2 })], {
                      total: 1,
                  })
        );
        await user.click(screen.getByRole('button', { name: 'Delete' }));

        await screen.findByTestId('notification-2');
        expect(screen.queryByRole('navigation')).toBeInTheDocument();
        expect(getNotifications).toHaveBeenLastCalledWith(0, 20, false);
    });

    it('Mark all read with unread only on refetches the list', async () => {
        const getNotifications = vi
            .spyOn(notificationService, 'getNotifications')
            .mockResolvedValue(buildNotificationPage([buildNotification()]));
        vi.spyOn(notificationService, 'markAllRead').mockResolvedValue(
            undefined as never
        );
        renderWithProviders(
            <NotificationsProvider>
                <NotificationsPage />
            </NotificationsProvider>,
            { url: '/notifications' }
        );
        const user = userEvent.setup();
        await screen.findByTestId('notification-1');
        await user.click(screen.getByLabelText('Unread only'));
        await waitFor(() =>
            expect(getNotifications).toHaveBeenLastCalledWith(0, 20, true)
        );
        getNotifications.mockResolvedValue(buildNotificationPage([]));
        await user.click(
            await screen.findByRole('button', { name: 'Mark all as read' })
        );

        expect(
            await screen.findByText('No notifications.')
        ).toBeInTheDocument();
    });
});
