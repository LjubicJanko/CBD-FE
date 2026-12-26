import { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { notificationService } from '../api';
import NotificationsContext from '../store/NotificationsProvider/Notifications.context';
import { AppNotification } from '../types/Notification';
import { PaginatedResponse } from '../types/Response';
import { useSnackbar } from './useSnackbar';

type Options = {
    page: number;
    perPage: number;
    unreadOnly: boolean;
    onPagePastEnd?: (lastPage: number) => void;
};

type NotificationPage = PaginatedResponse<AppNotification[]>;

const isPastEnd = ({ data, total }: NotificationPage, page: number) =>
    data.length === 0 && page > 0 && total <= page;

const lastPageOf = ({ total }: NotificationPage) => Math.max(total - 1, 0);

export const useNotificationList = ({
    page,
    perPage,
    unreadOnly,
    onPagePastEnd,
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
                if (onPagePastEnd && isPastEnd(response, page)) {
                    onPagePastEnd(lastPageOf(response));
                    return;
                }
                setItems(response.data);
                setTotalPages(response.total);
                setIsLoading(false);
            })
            .catch((error) => {
                if (cancelled) return;
                console.error(error);
                showSnackbar(t('notifications.error'), 'error');
                setIsLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [page, perPage, unreadOnly, onPagePastEnd, showSnackbar, t]);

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

    const refetch = useCallback(async () => {
        const response = await notificationService.getNotifications(
            page,
            perPage,
            unreadOnly
        );
        if (onPagePastEnd && isPastEnd(response, page)) {
            onPagePastEnd(lastPageOf(response));
            return;
        }
        setItems(response.data);
        setTotalPages(response.total);
    }, [page, perPage, unreadOnly, onPagePastEnd]);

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
