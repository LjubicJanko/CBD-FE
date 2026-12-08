import { IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import MarkEmailUnreadIcon from '@mui/icons-material/MarkEmailUnread';
import classNames from 'classnames';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/sr';
import { useTranslation } from 'react-i18next';
import { AppNotification } from '../../types/Notification';
import { formatDateTime } from '../../util/date';
import { getNotificationMessageKey } from '../../util/notifications';
import * as Styled from './NotificationItem.styles';

dayjs.extend(relativeTime);

export type NotificationItemProps = {
    notification: AppNotification;
    onOpen: (notification: AppNotification) => void;
    onToggleRead: (notification: AppNotification) => void;
    onDelete: (notification: AppNotification) => void;
};

const NotificationItem = ({
    notification,
    onOpen,
    onToggleRead,
    onDelete,
}: NotificationItemProps) => {
    const { t, i18n } = useTranslation();

    const actor =
        notification.actorType === 'CUSTOMER'
            ? t('notifications.customer')
            : (notification.actorName ?? t('notifications.unknown-actor'));

    const message = t(
        `notifications.message.${getNotificationMessageKey(notification)}`,
        {
            ACTOR: actor,
            ORDER: notification.orderName,
            FROM: notification.fromStatus ? t(notification.fromStatus) : '',
            TO: notification.toStatus ? t(notification.toStatus) : '',
        }
    );

    const relative = dayjs(notification.createdAt)
        .locale(i18n.language === 'rs' ? 'sr' : 'en')
        .fromNow();

    const toggleLabel = t(
        notification.read
            ? 'notifications.mark-unread'
            : 'notifications.mark-read'
    );

    return (
        <Styled.NotificationItemContainer
            className={classNames('notification-item', {
                'notification-item--unread': !notification.read,
            })}
            data-testid={`notification-${notification.id}`}
        >
            <button
                type="button"
                className="notification-item__main"
                onClick={() => onOpen(notification)}
            >
                <span className="notification-item__message">{message}</span>
                <span className="notification-item__meta">
                    <Tooltip title={relative}>
                        <span className="notification-item__time">
                            {formatDateTime(notification.createdAt)}
                        </span>
                    </Tooltip>
                    <span className="notification-item__order">
                        {notification.orderName}
                    </span>
                </span>
            </button>
            <div className="notification-item__actions">
                <Tooltip title={toggleLabel}>
                    <IconButton
                        size="small"
                        aria-label={toggleLabel}
                        onClick={() => onToggleRead(notification)}
                    >
                        {notification.read ? (
                            <MarkEmailUnreadIcon fontSize="small" />
                        ) : (
                            <MarkEmailReadIcon fontSize="small" />
                        )}
                    </IconButton>
                </Tooltip>
                <Tooltip title={t('notifications.delete')}>
                    <IconButton
                        size="small"
                        aria-label={t('notifications.delete')}
                        onClick={() => onDelete(notification)}
                    >
                        <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </div>
        </Styled.NotificationItemContainer>
    );
};

export default NotificationItem;
