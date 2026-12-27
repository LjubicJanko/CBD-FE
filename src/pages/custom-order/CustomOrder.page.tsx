import { CircularProgress } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { publicTenantService } from '../../api';
import { getLogoAbsoluteUrl } from '../../api/services/platform';
import { PublicTenant } from '../../api/services/publicTenant';
import NoContent from '../../components/no-content/NoContent.component';
import PageBanner from '../../components/page-banner/PageBanner.component';
import { useApplyTenantBranding } from '../../hooks/useApplyTenantBranding';
import { useApplyTenantTheme } from '../../hooks/useApplyTenantTheme';
import { Feature, offersCustomOrders } from '../../util/features';
import { isReservedSlug } from '../../util/reservedSlugs';
import * as Styled from './CustomOrder.styles';
import CustomOrderWizard from './CustomOrderWizard.component';

const CustomOrderPage = () => {
    const { t } = useTranslation();
    const { tenantSlug = '' } = useParams<{ tenantSlug: string }>();

    const [tenant, setTenant] = useState<PublicTenant | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setTenant(null);
        if (isReservedSlug(tenantSlug)) {
            setLoading(false);
            return;
        }
        setLoading(true);
        publicTenantService
            .getTenantBySlug(tenantSlug)
            .then((data) => {
                if (!cancelled) setTenant(data);
            })
            .catch(console.error)
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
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

    if (loading) {
        return (
            <Styled.CustomOrderContainer className="custom-order">
                <div className="custom-order__loader">
                    <CircularProgress />
                </div>
            </Styled.CustomOrderContainer>
        );
    }

    if (!tenant || !offersCustomOrders(tenant.features)) {
        return (
            <Styled.CustomOrderContainer className="custom-order">
                <NoContent message={t('home.tenantNotFound')} />
            </Styled.CustomOrderContainer>
        );
    }

    const logo = getLogoAbsoluteUrl(tenant.logoUrl);

    return (
        <Styled.CustomOrderContainer className="custom-order">
            <PageBanner page="ORDER" />
            <header className="custom-order__brand">
                {logo && <img src={logo} alt="" />}
                <h1>{tenant.name}</h1>
            </header>
            <CustomOrderWizard key={tenantSlug} tenantSlug={tenantSlug} />
        </Styled.CustomOrderContainer>
    );
};

export default CustomOrderPage;
