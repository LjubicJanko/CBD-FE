import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { notificationService } from '../../api';
import NotificationsProvider from '../../store/NotificationsProvider';
import {
    buildNotification,
    buildNotificationPage,
} from '../../test/notificationFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { AppNotification } from '../../types/Notification';
import NotificationBell from './NotificationBell.component';

const LocationProbe = () => {
    const { pathname, search, hash } = useLocation();
    return <div data-testid="location">{`${pathname}${search}${hash}`}</div>;
};

const renderBell = ({
    count = 0,
    items = [],
}: { count?: number; items?: AppNotification[] } = {}) => {
    const getUnreadCount = vi
        .spyOn(notificationService, 'getUnreadCount')
        .mockResolvedValue({ count });
    const getNotifications = vi
        .spyOn(notificationService, 'getNotifications')
        .mockResolvedValue(buildNotificationPage(items));
    const result = renderWithProviders(
        <NotificationsProvider>
            <NotificationBell />
            <LocationProbe />
        </NotificationsProvider>,
        { url: '/profile' }
    );
    return { ...result, getUnreadCount, getNotifications };
};

const openPanel = async (user = userEvent.setup()) => {
    await user.click(screen.getByRole('button', { name: /^Notifications/ }));
    return user;
};

const setVisibility = (state: 'visible' | 'hidden') =>
    Object.defineProperty(document, 'visibilityState', {
        value: state,
        configurable: true,
    });

afterEach(() => {
    vi.useRealTimers();
    setVisibility('visible');
});

describe('Order change notifications: bell', () => {
    it('Bell shows the unread count', async () => {
        renderBell({ count: 3 });
        expect(
            await screen.findByTestId('notification-badge')
        ).toHaveTextContent(/^3$/);
    });

    it('Badge caps at 9+', async () => {
        renderBell({ count: 12 });
        expect(
            await screen.findByTestId('notification-badge')
        ).toHaveTextContent('9+');
    });

    it('Badge shows 9 as is, without the plus', async () => {
        renderBell({ count: 9 });
        expect(
            await screen.findByTestId('notification-badge')
        ).toHaveTextContent(/^9$/);
    });

    it('No badge when nothing is unread', async () => {
        const { getUnreadCount } = renderBell({ count: 0 });
        await waitFor(() => expect(getUnreadCount).toHaveBeenCalled());
        expect(screen.queryByTestId('notification-badge')).toBeNull();
    });

    it('Count is polled every 30 seconds while visible', async () => {
        vi.useFakeTimers();
        const { getUnreadCount } = renderBell({ count: 1 });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(0);
        });
        expect(getUnreadCount).toHaveBeenCalledTimes(1);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(30_000);
        });
        expect(getUnreadCount).toHaveBeenCalledTimes(2);

        setVisibility('hidden');
        await act(async () => {
            await vi.advanceTimersByTimeAsync(60_000);
        });
        expect(getUnreadCount).toHaveBeenCalledTimes(2);

        setVisibility('visible');
        await act(async () => {
            document.dispatchEvent(new Event('visibilitychange'));
        });
        expect(getUnreadCount).toHaveBeenCalledTimes(3);
    });
});

describe('Order change notifications: panel', () => {
    it('Panel lists the latest notifications', async () => {
        const { getNotifications } = renderBell({
            count: 1,
            items: [
                buildNotification({ id: 1, read: false }),
                buildNotification({ id: 2, read: true, orderName: 'Hoodies' }),
            ],
        });
        await openPanel();

        const unread = await screen.findByTestId('notification-1');
        expect(getNotifications).toHaveBeenCalledWith(0, 20, false);
        expect(unread).toHaveTextContent(
            'marko moved order Jerseys from Design to Print ready'
        );
        expect(unread).toHaveTextContent('08.12.2026 09:30');
        expect(unread).toHaveClass('notification-item--unread');
        expect(screen.getByTestId('notification-2')).not.toHaveClass(
            'notification-item--unread'
        );
    });

    it('Customer events show "Customer"', async () => {
        renderBell({
            items: [
                buildNotification({
                    type: 'EXTENSION_REQUESTED',
                    actorType: 'CUSTOMER',
                    actorName: null,
                    fromStatus: null,
                    toStatus: null,
                }),
            ],
        });
        await openPanel();
        expect(await screen.findByTestId('notification-1')).toHaveTextContent(
            'Customer requested an extension of order Jerseys'
        );
    });

    it.each([
        ['ACTIVE', 'PAUSED', 'paused order Jerseys'],
        ['PAUSED', 'ACTIVE', 'resumed order Jerseys'],
        ['ACTIVE', 'CANCELED', 'canceled order Jerseys'],
        ['ACTIVE', 'ARCHIVED', 'archived order Jerseys'],
        ['ARCHIVED', 'ACTIVE', 'restored order Jerseys'],
    ])('Execution status wording: %s to %s', async (from, to, expected) => {
        renderBell({
            items: [
                buildNotification({
                    type: 'EXECUTION_STATUS_CHANGED',
                    fromStatus: null,
                    toStatus: null,
                    fromExecutionStatus: from,
                    executionStatus: to,
                }),
            ],
        });
        await openPanel();
        expect(await screen.findByTestId('notification-1')).toHaveTextContent(
            `marko ${expected}`
        );
    });

    it('Clicking an item marks it read and deep-links to the history row', async () => {
        const setRead = vi
            .spyOn(notificationService, 'setRead')
            .mockResolvedValue();
        renderBell({
            count: 1,
            items: [buildNotification({ orderId: 5, historyId: 42 })],
        });
        const user = await openPanel();

        await user.click(
            within(await screen.findByTestId('notification-1')).getByText(
                /moved order/
            )
        );

        expect(setRead).toHaveBeenCalledWith(1, true);
        expect(screen.getByTestId('location')).toHaveTextContent(
            '/dashboard?orderId=5&historyId=42'
        );
        await waitFor(() =>
            expect(screen.queryByTestId('notification-badge')).toBeNull()
        );
    });

    it('omits historyId from the link when the notification has none', async () => {
        vi.spyOn(notificationService, 'setRead').mockResolvedValue();
        renderBell({
            items: [buildNotification({ historyId: null, read: true })],
        });
        const user = await openPanel();
        await user.click(
            within(await screen.findByTestId('notification-1')).getByText(
                /moved order/
            )
        );
        expect(screen.getByTestId('location')).toHaveTextContent(
            '/dashboard?orderId=5'
        );
        expect(screen.getByTestId('location')).not.toHaveTextContent(
            'historyId'
        );
    });

    it('Toggle read and delete an item', async () => {
        const setRead = vi
            .spyOn(notificationService, 'setRead')
            .mockResolvedValue();
        const remove = vi
            .spyOn(notificationService, 'deleteNotification')
            .mockResolvedValue();
        const { getNotifications } = renderBell({
            count: 0,
            items: [buildNotification({ read: true })],
        });
        const user = await openPanel();
        const item = await screen.findByTestId('notification-1');

        await user.click(
            within(item).getByRole('button', { name: 'Mark as unread' })
        );
        expect(setRead).toHaveBeenCalledWith(1, false);
        await waitFor(() =>
            expect(screen.getByTestId('notification-badge')).toHaveTextContent(
                '1'
            )
        );
        expect(item).toHaveClass('notification-item--unread');

        getNotifications.mockResolvedValue(buildNotificationPage([]));
        await user.click(within(item).getByRole('button', { name: 'Delete' }));
        expect(remove).toHaveBeenCalledWith(1);
        await waitFor(() =>
            expect(screen.queryByTestId('notification-1')).toBeNull()
        );
        expect(screen.queryByTestId('notification-badge')).toBeNull();
    });

    it('Mark all read and delete all read', async () => {
        const markAll = vi
            .spyOn(notificationService, 'markAllRead')
            .mockResolvedValue();
        const deleteRead = vi
            .spyOn(notificationService, 'deleteAllRead')
            .mockResolvedValue();
        const { getNotifications } = renderBell({
            count: 2,
            items: [
                buildNotification({ id: 1, read: false }),
                buildNotification({ id: 2, read: false }),
            ],
        });
        const user = await openPanel();
        await screen.findByTestId('notification-1');

        getNotifications.mockResolvedValue(
            buildNotificationPage([
                buildNotification({ id: 1, read: true }),
                buildNotification({ id: 2, read: true }),
            ])
        );
        await user.click(
            screen.getByRole('button', { name: 'Mark all as read' })
        );
        expect(markAll).toHaveBeenCalled();
        await waitFor(() =>
            expect(screen.queryByTestId('notification-badge')).toBeNull()
        );

        getNotifications.mockResolvedValue(buildNotificationPage([]));
        await user.click(
            screen.getByRole('button', { name: 'Delete all read' })
        );
        expect(deleteRead).toHaveBeenCalled();
        await waitFor(() =>
            expect(screen.queryByTestId('notification-1')).toBeNull()
        );
        expect(screen.queryByTestId('notification-2')).toBeNull();
    });

    it('Empty state', async () => {
        renderBell({ items: [] });
        await openPanel();
        expect(
            await screen.findByText('No notifications.')
        ).toBeInTheDocument();
    });

    it('View all opens the notifications page', async () => {
        renderBell({ items: [] });
        const user = await openPanel();
        await user.click(
            await screen.findByRole('button', { name: 'View all' })
        );
        expect(screen.getByTestId('location')).toHaveTextContent(
            '/notifications'
        );
    });

    it('Gear opens the preferences', async () => {
        renderBell({ items: [] });
        const user = await openPanel();
        await user.click(
            await screen.findByRole('button', {
                name: 'Notification settings',
            })
        );
        expect(screen.getByTestId('location')).toHaveTextContent(
            '/profile?tab=personal-info#notification-preferences'
        );
    });
});

describe('Late order warnings: bell', () => {
    it.each(['ORDER_AT_RISK', 'ORDER_LATE'] as const)(
        'Clicking a %s notification opens the order without historyId',
        async (type) => {
            vi.spyOn(notificationService, 'setRead').mockResolvedValue(
                undefined as never
            );
            renderBell({
                count: 1,
                items: [
                    buildNotification({
                        type,
                        actorType: 'SYSTEM',
                        actorName: null,
                        historyId: null,
                        dueDate: '2026-12-27',
                    }),
                ],
            });
            const user = await openPanel();
            await user.click(
                await screen.findByRole('button', { name: /27\.12\.2026/ })
            );
            await waitFor(() =>
                expect(screen.getByTestId('location')).toHaveTextContent(
                    /^\/dashboard\?orderId=5$/
                )
            );
        }
    );
});
