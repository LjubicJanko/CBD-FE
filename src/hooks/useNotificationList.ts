import { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { notificationService } from '../api';
import NotificationsContext from '../store/NotificationsProvider/Notifications.context';
import { AppNotification } from '../types/Notification';
import { useSnackbar } from './useSnackbar';

type Options = {
    page: number;
    perPage: number;
    unreadOnly: boolean;
    /** Called to step back a page when the current one becomes empty. */
    onPageChange?: (page: number) => void;
};

/**
 * Loads one page of notifications and keeps it in sync with the actions the
 * list offers (read/unread, delete, mark all, delete all read). The unread
 * count lives in NotificationsContext; failures surface through the snackbar.
 */
export const useNotificationList = ({
    page,
    perPage,
    unreadOnly,
    onPageChange,
}: Options) => {
    const { t } = useTranslation();
    const { showSnackbar } = useSnackbar();
    const actions = useContext(NotificationsContext);

    const [items, setItems] = useState<AppNotification[]>([]);
    const [totalPages, setTotalPages] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setIsLoading(true);
        notificationService
            .getNotifications(page, perPage, unreadOnly)
            .then((response) => {
                if (cancelled) return;
                setItems(response.data);
                setTotalPages(response.total);
            })
            .catch((error) => {
                if (cancelled) return;
                console.error(error);
                showSnackbar(t('notifications.error'), 'error');
            })
            .finally(() => {
                if (!cancelled) setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [page, perPage, unreadOnly, showSnackbar, t]);

    const run = useCallback(
        async (
            action: () => Promise<void>,
            onDone: () => void | Promise<void>
        ) => {
            try {
                await action();
                await onDone();
            } catch (error) {
                console.error(error);
                showSnackbar(t('notifications.error'), 'error');
                actions.refreshCount();
            }
        },
        [actions, showSnackbar, t]
    );

    // Re-sync the page and pager with the server after an action that can
    // change which rows belong here; steps back when the page ran out.
    const refetch = useCallback(async () => {
        const response = await notificationService.getNotifications(
            page,
            perPage,
            unreadOnly
        );
        if (response.data.length === 0 && page > 0 && onPageChange) {
            onPageChange(page - 1);
            return;
        }
        setItems(response.data);
        setTotalPages(response.total);
    }, [page, perPage, unreadOnly, onPageChange]);

    const setRead = useCallback(
        (notification: AppNotification, read: boolean) =>
            run(
                () => actions.setRead(notification, read),
                () =>
                    setItems((prev) =>
                        prev.map((item) =>
                            item.id === notification.id
                                ? { ...item, read }
                                : item
                        )
                    )
            ),
        [actions, run]
    );

    const remove = useCallback(
        (notification: AppNotification) =>
            run(() => actions.remove(notification), refetch),
        [actions, run, refetch]
    );

    const markAllRead = useCallback(
        () => run(() => actions.markAllRead(), refetch),
        [actions, run, refetch]
    );

    const deleteAllRead = useCallback(
        () => run(() => actions.deleteAllRead(), refetch),
        [actions, run, refetch]
    );

    return {
        items,
        totalPages,
        isLoading,
        setRead,
        remove,
        markAllRead,
        deleteAllRead,
    };
};
