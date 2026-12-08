import { IconButton } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import NotificationsContext from '../../store/NotificationsProvider/Notifications.context';
import NotificationPanel from '../notification-panel/NotificationPanel.component';
import * as Styled from './NotificationBell.styles';

const MAX_BADGE = 9;

/** Header bell with the unread badge; toggles the notification panel. */
const NotificationBell = () => {
    const { t } = useTranslation();
    const { enabled, unreadCount } = useContext(NotificationsContext);
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    if (!enabled) return null;

    return (
        <Styled.NotificationBellContainer className="notification-bell">
            <IconButton
                className="notification-bell__btn"
                aria-label={t('notifications.bell-aria', {
                    COUNT: unreadCount,
                })}
                onClick={(event) =>
                    setAnchorEl(anchorEl ? null : event.currentTarget)
                }
            >
                <NotificationsIcon />
            </IconButton>
            {unreadCount > 0 && (
                <span
                    className="notification-bell__badge"
                    data-testid="notification-badge"
                >
                    {unreadCount > MAX_BADGE ? `${MAX_BADGE}+` : unreadCount}
                </span>
            )}
            {anchorEl && (
                <NotificationPanel
                    anchorEl={anchorEl}
                    onClose={() => setAnchorEl(null)}
                />
            )}
        </Styled.NotificationBellContainer>
    );
};

export default NotificationBell;
