import { FormControlLabel, Switch } from '@mui/material';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { notificationService } from '../../../../api';
import { useSnackbar } from '../../../../hooks/useSnackbar';
import { NotificationPreference } from '../../../../types/Notification';
import * as Styled from './NotificationPreferences.styles';

export const NOTIFICATION_PREFERENCES_ID = 'notification-preferences';

/**
 * Per-type notification switches. Hidden while loading and when the user can
 * receive no notification type. A failed save reverts the switch; switches
 * are disabled while a save is in flight so toggles never overlap.
 */
const NotificationPreferences = () => {
    const { t } = useTranslation();
    const { showSnackbar } = useSnackbar();
    const [preferences, setPreferences] = useState<NotificationPreference[]>(
        []
    );
    const [isSaving, setIsSaving] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);
    const location = useLocation();

    useEffect(() => {
        let cancelled = false;
        notificationService
            .getPreferences()
            .then((data) => {
                if (!cancelled) setPreferences(data);
            })
            .catch((error) => {
                if (cancelled) return;
                console.error(error);
                showSnackbar(t('notifications.error'), 'error');
            });
        return () => {
            cancelled = true;
        };
    }, [showSnackbar, t]);

    const hasSection = preferences.length > 0;
    useEffect(() => {
        if (hasSection && location.hash === `#${NOTIFICATION_PREFERENCES_ID}`) {
            sectionRef.current?.scrollIntoView?.({ behavior: 'smooth' });
        }
    }, [hasSection, location.hash, location.key]);

    const handleToggle = useCallback(
        async (type: NotificationPreference['type'], enabled: boolean) => {
            const previous = preferences;
            const next = previous.map((preference) =>
                preference.type === type
                    ? { ...preference, enabled }
                    : preference
            );
            setPreferences(next);
            setIsSaving(true);
            try {
                setPreferences(
                    await notificationService.updatePreferences(next)
                );
                showSnackbar(t('notifications.preferences-saved'), 'success');
            } catch (error) {
                console.error(error);
                setPreferences(previous);
                showSnackbar(t('notifications.error'), 'error');
            } finally {
                setIsSaving(false);
            }
        },
        [preferences, showSnackbar, t]
    );

    if (!hasSection) return null;

    return (
        <Styled.NotificationPreferencesContainer
            id={NOTIFICATION_PREFERENCES_ID}
            ref={sectionRef}
        >
            <h3>{t('notifications.preferences-title')}</h3>
            {preferences.map((preference) => (
                <FormControlLabel
                    key={preference.type}
                    className="notification-preferences__option"
                    control={
                        <Switch
                            checked={preference.enabled}
                            disabled={isSaving}
                            onChange={(event) =>
                                handleToggle(
                                    preference.type,
                                    event.target.checked
                                )
                            }
                        />
                    }
                    label={t(`notifications.type.${preference.type}`)}
                />
            ))}
        </Styled.NotificationPreferencesContainer>
    );
};

export default NotificationPreferences;
