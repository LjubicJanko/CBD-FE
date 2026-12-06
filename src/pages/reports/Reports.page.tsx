import { useCallback, useEffect, useMemo, useState } from 'react';
import * as Styled from './Reports.styles';
import theme from '../../styles/theme';
import { useIsCompanyAdmin } from '../../hooks/useRole';
import reportsService from '../../api/services/reports';
import { OrderReport, StatusDurationReport } from '../../types/Report';
import { CircularProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import dayjs, { Dayjs } from 'dayjs';
import { statusColors } from '../../util/util';
import { formatCurrency, formatNonNegativeCurrency } from '../../util/currency';
import useQueryParams from '../../hooks/useQueryParams';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from 'recharts';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DATE_FORMAT } from '../../util/date';

const formatDuration = (hours: number): string => {
    if (hours < 1) {
        return `${Math.round(hours * 60)}m`;
    }
    const days = Math.floor(hours / 24);
    const remainingHours = Math.round(hours % 24);
    if (days === 0) {
        return `${remainingHours}h`;
    }
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
};

const STATUS_COLOR_MAP: Record<string, string> = {
    ...statusColors,
};

const CustomTooltip = ({
    active,
    payload,
    t,
}: {
    active?: boolean;
    payload?: {
        payload: {
            status: string;
            percentage: number;
            averageHours: number;
        };
    }[];
    t: (key: string) => string;
}) => {
    if (!active || !payload?.length) return null;
    const { status, percentage, averageHours } = payload[0].payload;
    return (
        <div
            style={{
                background: theme.SURFACE_SOLID,
                border: `1px solid ${theme.PRIMARY_2}`,
                borderRadius: 10,
                padding: '10px 14px',
                color: theme.SECONDARY_1,
                fontSize: 13,
                lineHeight: 1.6,
                boxShadow: `0 8px 24px ${theme.SHADOW_STRONG}`,
            }}
        >
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{t(status)}</div>
            <div style={{ color: theme.PRIMARY_2 }}>
                {clampPercentage(percentage, 1)}%
            </div>
            <div style={{ color: theme.SECONDARY_2 }}>
                Avg: {formatDuration(averageHours)}
            </div>
        </div>
    );
};

const clampPercentage = (value: number, decimals: number): string => {
    if (value > 0 && value < 100) {
        const max = 100 - Math.pow(10, -decimals);
        const min = Math.pow(10, -decimals);
        return Math.min(max, Math.max(min, value)).toFixed(decimals);
    }
    return value.toFixed(decimals);
};

const RADIAN = Math.PI / 180;
const renderCustomLabel = ((props: {
    cx: number;
    cy: number;
    midAngle: number;
    innerRadius: number;
    outerRadius: number;
    percentage: number;
}) => {
    const { cx, cy, midAngle, innerRadius, outerRadius, percentage } = props;
    if (percentage < 5) return null;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    return (
        <text
            x={x}
            y={y}
            fill={theme.SECONDARY_1}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={12}
            fontWeight={600}
        >
            {`${clampPercentage(percentage, 0)}%`}
        </text>
    );
}) as unknown as (typeof Pie.prototype)['props']['label'];

const ReportsPage = () => {
    const { t } = useTranslation();
    const { params, setMultipleQParams } = useQueryParams<{
        from: string;
        to: string;
    }>();

    const [from, setFrom] = useState<Dayjs>(
        params.from ? dayjs(params.from) : dayjs().startOf('month')
    );
    const [to, setTo] = useState<Dayjs>(
        params.to ? dayjs(params.to) : dayjs().endOf('month')
    );
    const [report, setReport] = useState<OrderReport | null>(null);
    const [durationReport, setDurationReport] =
        useState<StatusDurationReport | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const [bankTotal, setBankTotal] = useState<number | null>(null);

    const isAdmin = useIsCompanyAdmin();

    const fromStr = useMemo(() => from.format('YYYY-MM-DD'), [from]);
    const toStr = useMemo(() => to.format('YYYY-MM-DD'), [to]);

    const paymentsReportLink = (tab: 'payments' | 'unpaid') =>
        `/reports/payments?tab=${tab}&from=${fromStr}&to=${toStr}`;

    // Admin-only: a single row is enough, only totals.bankTotal is used. A
    // failure just hides the figure, the link to the full page still renders.
    useEffect(() => {
        if (!isAdmin || from.isAfter(to, 'day')) {
            setBankTotal(null);
            return;
        }
        let isCurrent = true;
        reportsService
            .getPaymentsReport({ from: fromStr, to: toStr, perPage: 1 })
            .then((res) => {
                if (isCurrent) setBankTotal(res.totals.bankTotal);
            })
            .catch(() => {
                if (isCurrent) setBankTotal(null);
            });
        return () => {
            isCurrent = false;
        };
    }, [isAdmin, from, to, fromStr, toStr]);

    const fetchReports = useCallback(async () => {
        setIsLoading(true);
        try {
            const [orderData, durationData] = await Promise.all([
                reportsService.getOrderReport({
                    from: fromStr,
                    to: toStr,
                }),
                reportsService.getStatusDurationReport({
                    from: fromStr,
                    to: toStr,
                }),
            ]);
            setReport(orderData);
            setDurationReport(durationData);
        } catch {
            setReport(null);
            setDurationReport(null);
        } finally {
            setIsLoading(false);
        }
    }, [fromStr, toStr]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Styled.ReportsContainer className="reports-page">
                <div className="reports-page__header">
                    <h1 className="reports-page__title">{t('reports')}</h1>
                    <p className="reports-page__description">
                        {t('reports-description')}
                    </p>
                    <div className="reports-page__date-range">
                        <DatePicker
                            label={t('from')}
                            value={from}
                            onChange={(val) => {
                                if (!val) return;
                                setFrom(val);
                                setMultipleQParams({
                                    from: val.format('YYYY-MM-DD'),
                                    to: to.format('YYYY-MM-DD'),
                                });
                            }}
                            format={DATE_FORMAT}
                            slotProps={{
                                textField: { size: 'small' },
                            }}
                        />
                        <DatePicker
                            label={t('to')}
                            value={to}
                            onChange={(val) => {
                                if (!val) return;
                                setTo(val);
                                setMultipleQParams({
                                    from: from.format('YYYY-MM-DD'),
                                    to: val.format('YYYY-MM-DD'),
                                });
                            }}
                            format={DATE_FORMAT}
                            slotProps={{
                                textField: { size: 'small' },
                            }}
                        />
                    </div>
                </div>

                {isLoading ? (
                    <CircularProgress sx={{ alignSelf: 'center', mt: 4 }} />
                ) : (
                    <>
                        {report && (
                            <Styled.Section>
                                <Styled.SectionHeader>
                                    <h2 className="section__title">
                                        {t('overview')}
                                    </h2>
                                    <span className="section__subtitle">
                                        {t('overview-description')}
                                    </span>
                                </Styled.SectionHeader>
                                <Styled.StatsGrid>
                                    <Styled.StatCard $accent>
                                        <span className="stat-card__label">
                                            {t('total-orders')}
                                        </span>
                                        <span className="stat-card__value">
                                            {report.orderCount}
                                        </span>
                                        <span className="stat-card__breakdown">
                                            {report.regularOrderCount}{' '}
                                            {t('regular')} ·{' '}
                                            {report.extensionOrderCount}{' '}
                                            {t('extensions')}
                                        </span>
                                    </Styled.StatCard>
                                    <Styled.StatCard>
                                        <span className="stat-card__label">
                                            {t('total-acquisition-cost')}
                                        </span>
                                        <span className="stat-card__value">
                                            {formatCurrency(
                                                report.totalAcquisitionCost
                                            )}
                                        </span>
                                    </Styled.StatCard>
                                    <Styled.StatCard>
                                        <span className="stat-card__label">
                                            {t('avg-acquisition-cost')}
                                        </span>
                                        <span className="stat-card__value">
                                            {formatCurrency(
                                                report.averageAcquisitionCost
                                            )}
                                        </span>
                                    </Styled.StatCard>

                                    {isAdmin &&
                                        report.totalAmountPaid !== null && (
                                            <>
                                                <Styled.StatCardLink
                                                    to={paymentsReportLink(
                                                        'payments'
                                                    )}
                                                >
                                                    <span className="stat-card__label">
                                                        {t('total-collected')}
                                                    </span>
                                                    <span className="stat-card__value">
                                                        {formatCurrency(
                                                            report.totalAmountPaid!
                                                        )}
                                                    </span>
                                                </Styled.StatCardLink>
                                                <Styled.StatCard>
                                                    <span className="stat-card__label">
                                                        {t('total-sale-price')}
                                                    </span>
                                                    <span className="stat-card__value">
                                                        {formatCurrency(
                                                            report.totalSalePrice!
                                                        )}
                                                    </span>
                                                </Styled.StatCard>
                                                <Styled.StatCardLink
                                                    to={paymentsReportLink(
                                                        'unpaid'
                                                    )}
                                                >
                                                    <span className="stat-card__label">
                                                        {t('outstanding')}
                                                    </span>
                                                    <span className="stat-card__value">
                                                        {formatNonNegativeCurrency(
                                                            report.totalOutstanding!
                                                        )}
                                                    </span>
                                                </Styled.StatCardLink>
                                                <Styled.StatCard $accent>
                                                    <span className="stat-card__label">
                                                        {t('profit-margin')}
                                                    </span>
                                                    <span className="stat-card__value">
                                                        {formatCurrency(
                                                            report.profitMargin!
                                                        )}
                                                    </span>
                                                </Styled.StatCard>
                                            </>
                                        )}
                                </Styled.StatsGrid>
                            </Styled.Section>
                        )}

                        {isAdmin && (
                            <Styled.Section>
                                <Styled.SectionHeader>
                                    <h2 className="section__title">
                                        {t('payments')}
                                    </h2>
                                </Styled.SectionHeader>
                                <Styled.PaymentsEntry>
                                    {bankTotal !== null && (
                                        <Styled.StatCard $accent>
                                            <span className="stat-card__label">
                                                {t('bank-total')}
                                            </span>
                                            <span className="stat-card__value">
                                                {formatCurrency(bankTotal)}
                                            </span>
                                        </Styled.StatCard>
                                    )}
                                    <Styled.ViewAllLink
                                        to="/reports/payments?tab=payments"
                                    >
                                        {t('view-all-payments')}
                                    </Styled.ViewAllLink>
                                </Styled.PaymentsEntry>
                            </Styled.Section>
                        )}

                        <Styled.Section>
                            <Styled.SectionHeader>
                                <h2 className="section__title">
                                    {t('status-duration')}
                                </h2>
                                <span className="section__subtitle">
                                    {t('status-duration-description')}
                                    {durationReport &&
                                        durationReport.totalOrdersAnalyzed >
                                            0 &&
                                        ` · ${t('total-orders-analyzed')}: ${durationReport.totalOrdersAnalyzed}`}
                                </span>
                            </Styled.SectionHeader>

                            {!durationReport ||
                            durationReport.totalOrdersAnalyzed === 0 ? (
                                <Styled.ChartCard>
                                    <Styled.NoData>
                                        {t('no-completed-orders')}
                                    </Styled.NoData>
                                </Styled.ChartCard>
                            ) : (
                                <Styled.ChartCard>
                                    <ResponsiveContainer
                                        width="100%"
                                        height={380}
                                    >
                                        <PieChart>
                                            <Pie
                                                data={
                                                    durationReport.statusDurations
                                                }
                                                dataKey="percentage"
                                                nameKey="status"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={140}
                                                innerRadius={70}
                                                paddingAngle={3}
                                                stroke="none"
                                                label={renderCustomLabel}
                                                labelLine={false}
                                            >
                                                {durationReport.statusDurations.map(
                                                    (entry) => (
                                                        <Cell
                                                            key={entry.status}
                                                            fill={
                                                                STATUS_COLOR_MAP[
                                                                    entry.status
                                                                ] ||
                                                                theme.SECONDARY_2
                                                            }
                                                        />
                                                    )
                                                )}
                                            </Pie>
                                            <Tooltip
                                                content={
                                                    <CustomTooltip t={t} />
                                                }
                                            />
                                            <Legend
                                                verticalAlign="bottom"
                                                iconType="circle"
                                                iconSize={10}
                                                formatter={(value: string) => (
                                                    <span
                                                        style={{
                                                            color: theme.SECONDARY_1,
                                                            fontSize: 13,
                                                        }}
                                                    >
                                                        {t(value)}
                                                    </span>
                                                )}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </Styled.ChartCard>
                            )}
                        </Styled.Section>
                    </>
                )}
            </Styled.ReportsContainer>
        </LocalizationProvider>
    );
};

export default ReportsPage;
