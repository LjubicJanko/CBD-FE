import {
    Button,
    CircularProgress,
    FormControlLabel,
    Pagination,
    Switch,
} from '@mui/material';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import NotificationItem from '../../components/notification-item/NotificationItem.component';
import { useNotificationList } from '../../hooks/useNotificationList';
import { AppNotification } from '../../types/Notification';
import { getNotificationLink } from '../../util/notifications';
import * as Styled from './Notifications.styles';

export const NOTIFICATIONS_PAGE_SIZE = 20;

const NotificationsPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const [unreadOnly, setUnreadOnly] = useState(false);
    const list = useNotificationList({
        page,
        perPage: NOTIFICATIONS_PAGE_SIZE,
        unreadOnly,
        onPagePastEnd: setPage,
    });

    const handleOpen = useCallback(
        (notification: AppNotification) => {
            if (!notification.read) list.setRead(notification, true);
            navigate(getNotificationLink(notification));
        },
        [list, navigate]
    );

    return (
        <Styled.NotificationsPageContainer className="notifications-page">
            <h2 className="notifications-page__title">
                {t('notifications.title')}
            </h2>
            <div className="notifications-page__toolbar">
                <FormControlLabel
                    control={
                        <Switch
                            checked={unreadOnly}
                            onChange={(event) => {
                                setUnreadOnly(event.target.checked);
                                setPage(0);
                            }}
                        />
                    }
                    label={t('notifications.unread-only')}
                />
                <Button onClick={list.markAllRead}>
                    {t('notifications.mark-all-read')}
                </Button>
                <Button onClick={list.deleteAllRead}>
                    {t('notifications.delete-all-read')}
                </Button>
            </div>
            {list.isLoading ? (
                <div className="notifications-page__state">
                    <CircularProgress size={28} />
                </div>
            ) : list.items.length === 0 ? (
                <div className="notifications-page__state">
                    {t('notifications.empty')}
                </div>
            ) : (
                <ul className="notifications-page__list">
                    {list.items.map((notification) => (
                        <NotificationItem
                            key={notification.id}
                            notification={notification}
                            onOpen={handleOpen}
                            onToggleRead={(n) => list.setRead(n, !n.read)}
                            onDelete={list.remove}
                        />
                    ))}
                </ul>
            )}
            {list.totalPages > 0 && (
                <div className="notifications-page__pagination">
                    <Pagination
                        count={list.totalPages}
                        page={page + 1}
                        onChange={(_event, value) => setPage(value - 1)}
                    />
                </div>
            )}
        </Styled.NotificationsPageContainer>
    );
};

export default NotificationsPage;
