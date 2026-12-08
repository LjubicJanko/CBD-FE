import {
    AppNotification,
    NotificationPreference,
} from '../../types/Notification';
import { PaginatedResponse } from '../../types/Response';
import privateClient from '../privateClient';

const getNotifications = async (
    page: number,
    perPage: number,
    unreadOnly: boolean
): Promise<PaginatedResponse<AppNotification[]>> =>
    privateClient
        .get('/notifications', { params: { page, perPage, unreadOnly } })
        .then((res) => res.data);

const getUnreadCount = async (): Promise<{ count: number }> =>
    privateClient.get('/notifications/unread-count').then((res) => res.data);

const setRead = async (id: number, read: boolean): Promise<void> => {
    await privateClient.patch(`/notifications/${id}/read`, { read });
};

const markAllRead = async (): Promise<void> => {
    await privateClient.post('/notifications/read-all');
};

const deleteNotification = async (id: number): Promise<void> => {
    await privateClient.delete(`/notifications/${id}`);
};

const deleteAllRead = async (): Promise<void> => {
    await privateClient.delete('/notifications', {
        params: { readOnly: true },
    });
};

const getPreferences = async (): Promise<NotificationPreference[]> =>
    privateClient.get('/notifications/preferences').then((res) => res.data);

const updatePreferences = async (
    preferences: NotificationPreference[]
): Promise<NotificationPreference[]> =>
    privateClient
        .put('/notifications/preferences', preferences)
        .then((res) => res.data);

export default {
    getNotifications,
    getUnreadCount,
    setRead,
    markAllRead,
    deleteNotification,
    deleteAllRead,
    getPreferences,
    updatePreferences,
};
