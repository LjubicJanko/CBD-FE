import { createContext } from 'react';
import { AppNotification } from '../../types/Notification';

export interface NotificationsContextValue {
    /** False when the user has no tenant context or the tenant lacks orders. */
    enabled: boolean;
    unreadCount: number;
    refreshCount: () => Promise<void>;
    /** Calls the API and adjusts the count; rejects on failure. */
    setRead: (notification: AppNotification, read: boolean) => Promise<void>;
    markAllRead: () => Promise<void>;
    remove: (notification: AppNotification) => Promise<void>;
    deleteAllRead: () => Promise<void>;
}

export default createContext<NotificationsContextValue>({
    enabled: false,
    unreadCount: 0,
    refreshCount: () => Promise.resolve(),
    setRead: () => Promise.resolve(),
    markAllRead: () => Promise.resolve(),
    remove: () => Promise.resolve(),
    deleteAllRead: () => Promise.resolve(),
});
