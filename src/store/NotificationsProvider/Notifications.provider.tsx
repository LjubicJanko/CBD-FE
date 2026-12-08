import {
    PropsWithChildren,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
import { notificationService } from '../../api';
import { useHasFeature } from '../../hooks/useFeatures';
import { AppNotification } from '../../types/Notification';
import { Feature } from '../../util/features';
import AuthContext from '../AuthProvider/Auth.context';
import NotificationsContext from './Notifications.context';

export const NOTIFICATIONS_POLL_MS = 30_000;

const NotificationsProvider: React.FC<PropsWithChildren> = ({ children }) => {
    const { token } = useContext(AuthContext);
    // A superadmin without a selected tenant has no enabled features, so this
    // also keeps the provider idle on the tenant-less pages.
    const hasOrders = useHasFeature(Feature.ORDERS);
    const enabled = Boolean(token) && hasOrders;

    const [unreadCount, setUnreadCount] = useState(0);

    const refreshCount = useCallback(async () => {
        if (!enabled) return;
        try {
            const { count } = await notificationService.getUnreadCount();
            setUnreadCount(count);
        } catch (error) {
            console.error(error);
        }
    }, [enabled]);

    useEffect(() => {
        if (!enabled) {
            setUnreadCount(0);
            return;
        }
        refreshCount();
        const refreshIfVisible = () => {
            if (document.visibilityState === 'visible') refreshCount();
        };
        const interval = window.setInterval(
            refreshIfVisible,
            NOTIFICATIONS_POLL_MS
        );
        document.addEventListener('visibilitychange', refreshIfVisible);
        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', refreshIfVisible);
        };
    }, [enabled, refreshCount]);

    const adjustCount = useCallback((delta: number) => {
        setUnreadCount((count) => Math.max(0, count + delta));
    }, []);

    const setRead = useCallback(
        async (notification: AppNotification, read: boolean) => {
            await notificationService.setRead(notification.id, read);
            if (notification.read !== read) adjustCount(read ? -1 : 1);
        },
        [adjustCount]
    );

    const markAllRead = useCallback(async () => {
        await notificationService.markAllRead();
        setUnreadCount(0);
    }, []);

    const remove = useCallback(
        async (notification: AppNotification) => {
            await notificationService.deleteNotification(notification.id);
            if (!notification.read) adjustCount(-1);
        },
        [adjustCount]
    );

    const deleteAllRead = useCallback(async () => {
        await notificationService.deleteAllRead();
    }, []);

    const value = useMemo(
        () => ({
            enabled,
            unreadCount,
            refreshCount,
            setRead,
            markAllRead,
            remove,
            deleteAllRead,
        }),
        [
            enabled,
            unreadCount,
            refreshCount,
            setRead,
            markAllRead,
            remove,
            deleteAllRead,
        ]
    );

    return (
        <NotificationsContext.Provider value={value}>
            {children}
        </NotificationsContext.Provider>
    );
};

export default NotificationsProvider;
