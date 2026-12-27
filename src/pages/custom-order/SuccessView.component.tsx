import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { Button } from '@mui/material';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from '../../hooks/useSnackbar';

export type SuccessViewProps = {
    tenantSlug: string;
    trackingId: string;
};

const SuccessView = ({ tenantSlug, trackingId }: SuccessViewProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showSnackbar } = useSnackbar();
    const heading = useRef<HTMLHeadingElement>(null);
    const trackingPath = `/track/${tenantSlug}/${trackingId}`;

    useEffect(() => {
        heading.current?.focus();
    }, []);

    const copy = (text: string, messageKey: string) => {
        void navigator.clipboard.writeText(text);
        showSnackbar(t(messageKey), 'success');
    };

    return (
        <div className="custom-order__success">
            <CheckCircleOutlineIcon className="custom-order__success-icon" />
            <h2 ref={heading} tabIndex={-1}>
                {t('customOrder.success.title')}
            </h2>
            <p>{t('customOrder.success.text')}</p>
            <p className="custom-order__tracking-id">{trackingId}</p>
            <div className="custom-order__success-copy">
                <Button
                    variant="outlined"
                    startIcon={<ContentCopyIcon />}
                    onClick={() => copy(trackingId, 'tracking-id-coppied')}
                >
                    {t('customOrder.success.copyId')}
                </Button>
                <Button
                    variant="outlined"
                    startIcon={<ContentCopyIcon />}
                    onClick={() =>
                        copy(
                            `${window.location.origin}${trackingPath}`,
                            'url-copied'
                        )
                    }
                >
                    {t('customOrder.success.copyLink')}
                </Button>
            </div>
            <Button
                variant="contained"
                className="custom-order__primary"
                onClick={() => navigate(trackingPath, { replace: true })}
            >
                {t('customOrder.success.ok')}
            </Button>
        </div>
    );
};

export default SuccessView;
