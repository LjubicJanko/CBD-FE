import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notificationService } from '../../api';
import {
    buildNotification,
    buildNotificationPage,
} from '../../test/notificationFixtures';
import NotificationsProvider from '../../store/NotificationsProvider';
import { blockNetwork } from '../../test/blockNetwork';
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

const EMPTY_TEXT = 'No notifications.';

blockNetwork();

describe('Notification list when pages disappear', () => {
    const renderPage = () =>
        renderWithProviders(
            <NotificationsProvider>
                <NotificationsPage />
            </NotificationsProvider>,
            { url: '/notifications' }
        );

    const mockFourPages = () =>
        vi
            .spyOn(notificationService, 'getNotifications')
            .mockImplementation(async () =>
                buildNotificationPage([buildNotification()], { total: 4 })
            );

    const leaveOnePage = (getNotifications: ReturnType<typeof mockFourPages>) =>
        getNotifications.mockImplementation(async (page) =>
            buildNotificationPage(
                page === 0 ? [buildNotification({ id: 2 })] : [],
                { total: 1 }
            )
        );

    const openPage = async (number: number) => {
        const user = userEvent.setup();
        await user.click(
            await screen.findByRole('button', {
                name: `Go to page ${number}`,
            })
        );
        await screen.findByTestId('notification-1');
        return user;
    };

    const watchForEmptyMessage = () => {
        let wasShown = false;
        const observer = new MutationObserver(() => {
            wasShown ||= !!screen.queryByText(EMPTY_TEXT);
        });
        observer.observe(document.body, { childList: true, subtree: true });
        return () => {
            observer.disconnect();
            return wasShown;
        };
    };

    beforeEach(() => {
        vi.spyOn(notificationService, 'getUnreadCount').mockResolvedValue({
            count: 0,
        });
        vi.spyOn(notificationService, 'deleteAllRead').mockResolvedValue(
            undefined as never
        );
    });

    it('Several pages are gone after an action', async () => {
        const getNotifications = mockFourPages();
        renderPage();
        const user = await openPage(4);
        leaveOnePage(getNotifications);
        const stopWatching = watchForEmptyMessage();

        await user.click(
            screen.getByRole('button', { name: 'Delete all read' })
        );

        expect(await screen.findByTestId('notification-2')).toBeInTheDocument();
        expect(stopWatching()).toBe(false);
        expect(getNotifications).toHaveBeenLastCalledWith(0, 20, false);
        expect(screen.getByRole('button', { name: 'page 1' })).toBeVisible();
    });

    it('A page load lands past the last page', async () => {
        const getNotifications = mockFourPages();
        renderPage();
        await screen.findByTestId('notification-1');
        leaveOnePage(getNotifications);
        getNotifications.mockClear();

        await userEvent
            .setup()
            .click(screen.getByRole('button', { name: 'Go to page 4' }));

        expect(await screen.findByTestId('notification-2')).toBeInTheDocument();
        expect(getNotifications.mock.calls).toEqual([
            [3, 20, false],
            [0, 20, false],
        ]);
        expect(screen.getByRole('button', { name: 'page 1' })).toBeVisible();
    });

    it('Several pages remain and the last of them is shown', async () => {
        const getNotifications = mockFourPages();
        renderPage();
        const user = await openPage(4);
        getNotifications.mockImplementation(async (page) =>
            buildNotificationPage(
                page < 2 ? [buildNotification({ id: page + 10 })] : [],
                { total: 2 }
            )
        );

        await user.click(
            screen.getByRole('button', { name: 'Delete all read' })
        );

        expect(
            await screen.findByTestId('notification-11')
        ).toBeInTheDocument();
        expect(getNotifications).toHaveBeenLastCalledWith(1, 20, false);
    });

    it('The empty message does not flash while moving to an existing page', async () => {
        const getNotifications = mockFourPages();
        renderPage();
        await screen.findByTestId('notification-1');
        leaveOnePage(getNotifications);
        const stopWatching = watchForEmptyMessage();

        await userEvent
            .setup()
            .click(screen.getByRole('button', { name: 'Go to page 4' }));
        await screen.findByTestId('notification-2');

        expect(stopWatching()).toBe(false);
    });

    it('A failed page load shows an error and stops loading', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(notificationService, 'getNotifications').mockRejectedValue(
            new Error('boom')
        );
        const { showSnackbar } = renderPage();

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Something went wrong with notifications. Please try again.',
                'error'
            )
        );
        await waitFor(() =>
            expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
        );
    });

    it('The empty message is shown when none are left', async () => {
        const getNotifications = mockFourPages();
        renderPage();
        const user = await openPage(4);
        getNotifications.mockResolvedValue(
            buildNotificationPage([], { total: 0 })
        );

        await user.click(
            screen.getByRole('button', { name: 'Delete all read' })
        );

        expect(await screen.findByText(EMPTY_TEXT)).toBeInTheDocument();
        await waitFor(() =>
            expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
        );
        expect(getNotifications).toHaveBeenLastCalledWith(0, 20, false);
    });
});
