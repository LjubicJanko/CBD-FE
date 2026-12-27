import { Button, CircularProgress } from '@mui/material';
import classNames from 'classnames';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Section from '../../components/section/Section.component';
import * as Styled from './Home.styles';
import PageBanner from '../../components/page-banner/PageBanner.component';
import NoContent from '../../components/no-content/NoContent.component';
import { publicTenantService } from '../../api';
import { getLogoAbsoluteUrl } from '../../api/services/platform';
import { PublicTenant } from '../../api/services/publicTenant';
import { isReservedSlug } from '../../util/reservedSlugs';
import { Feature, offersCustomOrders } from '../../util/features';
import { useApplyTenantTheme } from '../../hooks/useApplyTenantTheme';
import { useApplyTenantBranding } from '../../hooks/useApplyTenantBranding';

const HomeComponent = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { tenantSlug } = useParams<{ tenantSlug?: string }>();
    const envSlug = import.meta.env.VITE_TENANT_SLUG as string | undefined;

    const [loading, setLoading] = useState<boolean>(Boolean(tenantSlug));
    const [notFound, setNotFound] = useState<boolean>(false);
    const [tenant, setTenant] = useState<PublicTenant | null>(null);

    useEffect(() => {
        if (!tenantSlug) {
            setLoading(false);
            setNotFound(false);
            return;
        }
        if (isReservedSlug(tenantSlug)) {
            setLoading(false);
            setNotFound(true);
            return;
        }
        setLoading(true);
        setNotFound(false);
        publicTenantService
            .getTenantBySlug(tenantSlug)
            .then((data) => setTenant(data))
            .catch(() => setNotFound(true))
            .finally(() => setLoading(false));
    }, [tenantSlug]);

    const themingEnabled = Boolean(tenant?.features?.includes(Feature.THEMING));
    useApplyTenantTheme(
        {
            accentColor: tenant?.accentColor,
            backgroundColor: tenant?.backgroundColor,
            textColor: tenant?.textColor,
            mutedTextColor: tenant?.mutedTextColor,
            subtleTextColor: tenant?.subtleTextColor,
        },
        themingEnabled
    );
    useApplyTenantBranding(tenant, tenantSlug, themingEnabled);

    const showOrderExtension = Boolean(
        tenantSlug && tenant?.features?.includes(Feature.ORDER_EXTENSION)
    );

    const showCustomOrder = Boolean(
        tenantSlug && offersCustomOrders(tenant?.features)
    );

    const showIdTracking =
        !tenantSlug ||
        Boolean(
            tenant?.features?.includes(Feature.CUSTOM_ORDER) ||
                tenant?.features?.includes(Feature.ORDER_EXTENSION)
        );

    const showSections =
        showCustomOrder || showOrderExtension || showIdTracking;
    const tenantLogo = getLogoAbsoluteUrl(tenant?.logoUrl);

    if (!tenantSlug && envSlug) {
        return <Navigate to={`/${envSlug}`} replace />;
    }

    if (loading) {
        return (
            <Styled.HomeContainer className="home home--loading">
                <CircularProgress />
            </Styled.HomeContainer>
        );
    }

    if (tenantSlug && notFound) {
        return (
            <Styled.HomeContainer className="home">
                <NoContent message={t('home.tenantNotFound')} />
            </Styled.HomeContainer>
        );
    }

    return (
        <Styled.HomeContainer className="home">
            <PageBanner page="HOME" />
            {showSections ? (
                <div
                    className={classNames('home__sections', {
                        'home__sections--three':
                            showCustomOrder &&
                            showOrderExtension &&
                            showIdTracking,
                    })}
                >
                    {showCustomOrder && (
                        <Section
                            title={t('custom-order-cta')}
                            to={`/custom-order/${tenantSlug}`}
                            panelClassName="home__sections__custom-panel"
                        />
                    )}
                    {showOrderExtension && (
                        <Section
                            title={t('order-jersey-cta')}
                            to={`/order-extension/${tenantSlug}`}
                            panelClassName="home__sections__order-panel"
                        />
                    )}
                    {showIdTracking && (
                        <Section
                            title={t('id-tracking')}
                            to={tenantSlug ? `/track/${tenantSlug}` : '/track'}
                            panelClassName="home__sections__tracking-panel"
                        />
                    )}
                </div>
            ) : (
                <div className="home__landing">
                    {tenantLogo && (
                        <img
                            className="home__landing__logo"
                            src={tenantLogo}
                            alt={tenant?.name ?? ''}
                        />
                    )}
                    {tenant?.name && (
                        <h1 className="home__landing__name">{tenant.name}</h1>
                    )}
                    <p className="home__landing__subtitle">
                        {t('home.loginPrompt')}
                    </p>
                    <Button
                        variant="contained"
                        className="home__landing__login"
                        onClick={() =>
                            navigate(
                                tenantSlug ? `/login/${tenantSlug}` : '/login'
                            )
                        }
                    >
                        {t('login')}
                    </Button>
                </div>
            )}
        </Styled.HomeContainer>
    );
};

export default HomeComponent;
