import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import reportsService from '../../api/services/reports';
import { renderWithProviders } from '../../test/renderWithProviders';
import { PaymentReportRow, PaymentsReport } from '../../types/Report';
import ReportsPaymentsPage from './ReportsPayments.page';

const CHIP = 'Include archived orders';

const buildRow = (
    overrides: Partial<PaymentReportRow> = {}
): PaymentReportRow => ({
    id: 1,
    orderId: 10,
    orderName: 'Jerseys',
    trackingId: 'TRK-1',
    payer: 'Pera',
    amount: 100,
    paymentDate: '2026-01-05',
    paymentMethod: 'CASH',
    note: null,
    orderExecutionStatus: 'ACTIVE',
    ...overrides,
});

const buildReport = (rows: PaymentReportRow[] = [buildRow()]): PaymentsReport =>
    ({
        data: rows,
        total: 3,
        totalElements: rows.length,
        currency: 'RSD',
        totals: {
            overall: 100,
            count: rows.length,
            bankTotal: 0,
            byMethod: {
                ACCOUNT: 0,
                CASH: 100,
                ON_SHIP: 0,
                INVOICE: 0,
                UNSPECIFIED: 0,
            },
        },
    }) as unknown as PaymentsReport;

const mockPayments = (report = buildReport()) =>
    vi.spyOn(reportsService, 'getPaymentsReport').mockResolvedValue(report);

const mockUnpaid = () =>
    vi.spyOn(reportsService, 'getUnpaidOrdersReport').mockResolvedValue({
        data: [],
        total: 1,
        totalElements: 0,
        currency: 'RSD',
        totals: {},
    } as never);

const open = async (query: string, report?: PaymentsReport) => {
    const spy = mockPayments(report);
    renderWithProviders(<ReportsPaymentsPage />, {
        url: `/reports/payments?${query}`,
    });
    await screen.findByText('Jerseys').catch(() => undefined);
    await waitFor(() => expect(spy).toHaveBeenCalled());
    return spy;
};

const chip = () => screen.getByRole('button', { name: CHIP });
const lastArgs = (spy: ReturnType<typeof mockPayments>) =>
    spy.mock.lastCall?.[0];

// jsdom has no Element.scrollTo (the table scrolls to top on new data).
Element.prototype.scrollTo = () => {};

afterEach(async () => {
    await i18n.changeLanguage('en');
});

describe('Payments report can include archived orders: page', () => {
    it('Chip is off by default', async () => {
        const spy = await open('tab=payments');
        expect(chip()).toHaveAttribute('aria-pressed', 'false');
        expect(lastArgs(spy)?.includeArchived).toBeFalsy();
    });

    it('Chip is on when archived=1', async () => {
        const spy = await open('tab=payments&archived=1');
        expect(chip()).toHaveAttribute('aria-pressed', 'true');
        expect(lastArgs(spy)?.includeArchived).toBe(true);
    });

    it.each(['0', 'true', 'yes', ''])(
        'Any other archived value means off (archived=%s)',
        async (value) => {
            const spy = await open(`tab=payments&archived=${value}`);
            expect(chip()).toHaveAttribute('aria-pressed', 'false');
            expect(lastArgs(spy)?.includeArchived).toBeFalsy();
        }
    );

    it('Turning the chip on', async () => {
        const spy = await open('tab=payments');
        await userEvent.setup().click(chip());
        expect(window.location.search).toContain('archived=1');
        await waitFor(() => expect(lastArgs(spy)?.includeArchived).toBe(true));
    });

    it('Turning the chip off', async () => {
        const spy = await open('tab=payments&archived=1');
        await userEvent.setup().click(chip());
        expect(window.location.search).not.toContain('archived');
        await waitFor(() => expect(lastArgs(spy)?.includeArchived).toBeFalsy());
    });

    it('Toggling the chip resets to the first page', async () => {
        const spy = await open('tab=payments');
        const user = userEvent.setup();
        await user.click(
            await screen.findByRole('button', { name: 'Go to page 3' })
        );
        await waitFor(() => expect(lastArgs(spy)?.page).toBe(2));
        await user.click(chip());
        await waitFor(() => {
            expect(lastArgs(spy)?.includeArchived).toBe(true);
            expect(lastArgs(spy)?.page).toBe(0);
        });
    });

    it('Toggling the chip keeps the other filters', async () => {
        const spy = await open('tab=payments&from=2026-01-01&to=2026-01-31');
        const user = userEvent.setup();
        await user.click(screen.getByRole('button', { name: 'Cash' }));
        await user.click(screen.getByRole('combobox'));
        await user.click(
            await screen.findByRole('option', { name: 'Oldest to newest' })
        );
        await user.click(chip());
        await waitFor(() => expect(lastArgs(spy)?.includeArchived).toBe(true));
        expect(lastArgs(spy)).toMatchObject({
            from: '2026-01-01',
            to: '2026-01-31',
            methods: ['CASH'],
            sort: 'asc',
        });
        expect(window.location.search).toContain('from=2026-01-01');
        expect(window.location.search).toContain('to=2026-01-31');
    });

    it('Chip state is kept when switching tabs', async () => {
        await open('tab=payments&archived=1');
        const unpaid = mockUnpaid();
        const user = userEvent.setup();
        await user.click(screen.getByRole('tab', { name: 'Unpaid orders' }));
        await waitFor(() => expect(unpaid).toHaveBeenCalled());
        expect(window.location.search).toContain('archived=1');
        expect(unpaid.mock.lastCall?.[0]).not.toHaveProperty('includeArchived');
        await user.click(screen.getByRole('tab', { name: 'Payments' }));
        expect(
            await screen.findByRole('button', { name: CHIP })
        ).toHaveAttribute('aria-pressed', 'true');
    });

    it.each([
        ['ACTIVE', 'Active'],
        ['PAUSED', 'Paused'],
        ['CANCELED', 'Canceled'],
        ['ARCHIVED', 'Archived'],
    ] as const)(
        'Order status column shows the translated status (%s)',
        async (status, label) => {
            await open(
                'tab=payments',
                buildReport([buildRow({ orderExecutionStatus: status })])
            );
            const row = (await screen.findByText('Jerseys')).closest('tr')!;
            expect(within(row).getByText(label)).toHaveAttribute(
                'data-label',
                'Order status'
            );
        }
    );

    it('Order status column is shown with the chip off', async () => {
        await open('tab=payments');
        expect(
            await screen.findByRole('columnheader', { name: 'Order status' })
        ).toBeInTheDocument();
    });

    it('Order status labels are translated to Serbian', async () => {
        await i18n.addResourceBundle(
            'rs',
            'translation',
            (await import('../../../public/locales/rs/translation.json'))
                .default
        );
        await i18n.changeLanguage('rs');
        await open('tab=payments');
        expect(
            screen.getByRole('button', {
                name: 'Uključi arhivirane porudžbine',
            })
        ).toBeInTheDocument();
        expect(
            await screen.findByRole('columnheader', {
                name: 'Status porudžbine',
            })
        ).toBeInTheDocument();
    });

    it('Unknown order status does not crash the table', async () => {
        await open(
            'tab=payments',
            buildReport([buildRow({ orderExecutionStatus: 'WEIRD' as never })])
        );
        const row = (await screen.findByText('Jerseys')).closest('tr')!;
        expect(within(row).getByText('WEIRD')).toBeInTheDocument();
    });

    it('Load failure keeps the chip state on retry', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const spy = vi
            .spyOn(reportsService, 'getPaymentsReport')
            .mockRejectedValueOnce(new Error('boom'))
            .mockResolvedValue(buildReport());
        renderWithProviders(<ReportsPaymentsPage />, {
            url: '/reports/payments?tab=payments&archived=1',
        });
        await screen.findByText('Could not load the payments report.');
        await userEvent
            .setup()
            .click(screen.getByRole('button', { name: 'Retry' }));
        await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
        expect(lastArgs(spy)?.includeArchived).toBe(true);
    });
});
