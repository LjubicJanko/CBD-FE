import { Button, CircularProgress, IconButton, Popover } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useNotificationList } from '../../hooks/useNotificationList';
import { useIsSuperadmin } from '../../hooks/useRole';
import { AppNotification } from '../../types/Notification';
import { getNotificationLink } from '../../util/notifications';
import NotificationItem from '../notification-item/NotificationItem.component';
import * as Styled from './NotificationPanel.styles';

export const PANEL_PER_PAGE = 20;

export type NotificationPanelProps = {
    anchorEl: HTMLElement | null;
    onClose: () => void;
};

/** Latest notifications, fetched each time the panel opens. */
const NotificationPanel = ({ anchorEl, onClose }: NotificationPanelProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const isSuperadmin = useIsSuperadmin();
    const list = useNotificationList({
        page: 0,
        perPage: PANEL_PER_PAGE,
        unreadOnly: false,
    });

    const go = useCallback(
        (path: string) => {
            onClose();
            navigate(path);
        },
        [navigate, onClose]
    );

    const handleOpen = useCallback(
        (notification: AppNotification) => {
            if (!notification.read) list.setRead(notification, true);
            go(getNotificationLink(notification));
        },
        [go, list]
    );

    return (
        <Popover
            open={Boolean(anchorEl)}
            anchorEl={anchorEl}
            onClose={onClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
            <Styled.NotificationPanelContainer className="notification-panel">
                <h3 className="notification-panel__title">
                    {t('notifications.title')}
                </h3>
                {list.isLoading ? (
                    <div className="notification-panel__state">
                        <CircularProgress size={24} />
                    </div>
                ) : list.items.length === 0 ? (
                    <div className="notification-panel__state">
                        {t('notifications.empty')}
                    </div>
                ) : (
                    <ul className="notification-panel__list">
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
                <div className="notification-panel__footer">
                    <Button size="small" onClick={list.markAllRead}>
                        {t('notifications.mark-all-read')}
                    </Button>
                    <Button size="small" onClick={list.deleteAllRead}>
                        {t('notifications.delete-all-read')}
                    </Button>
                    <Button size="small" onClick={() => go('/notifications')}>
                        {t('notifications.view-all')}
                    </Button>
                    {!isSuperadmin && (
                        <IconButton
                            size="small"
                            aria-label={t('notifications.settings')}
                            onClick={() =>
                                go(
                                    '/profile?tab=personal-info#notification-preferences'
                                )
                            }
                        >
                            <SettingsIcon fontSize="small" />
                        </IconButton>
                    )}
                </div>
            </Styled.NotificationPanelContainer>
        </Popover>
    );
};

export default NotificationPanel;
