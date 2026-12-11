import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import reportsService from '../../api/services/reports';
import { renderWithProviders } from '../../test/renderWithProviders';
import ReportsPage from './Reports.page';

const setup = async () => {
    const payments = vi
        .spyOn(reportsService, 'getPaymentsReport')
        .mockResolvedValue({ totals: { bankTotal: 5 } } as never);
    vi.spyOn(reportsService, 'getOrderReport').mockResolvedValue({
        orderCount: 1,
        regularOrderCount: 1,
        extensionOrderCount: 0,
        totalAcquisitionCost: 0,
        averageAcquisitionCost: 0,
        totalAmountPaid: 10,
        totalSalePrice: 10,
        totalOutstanding: 0,
        profitMargin: 0,
    });
    vi.spyOn(reportsService, 'getStatusDurationReport').mockResolvedValue({
        totalOrdersAnalyzed: 0,
        statusDurations: [],
    });
    renderWithProviders(<ReportsPage />, {
        url: '/reports',
        roles: ['company_admin'],
    });
    await waitFor(() => expect(payments).toHaveBeenCalled());
    return payments;
};

describe('Payments report can include archived orders: overview', () => {
    it('Overview "View all payments" opens with the chip on', async () => {
        await setup();
        const link = await screen.findByRole('link', {
            name: 'View all payments',
        });
        expect(link).toHaveAttribute(
            'href',
            '/reports/payments?tab=payments&archived=1'
        );
    });

    it('Overview "Total collected" link has no archived param', async () => {
        await setup();
        const link = (await screen.findByText('Total Collected')).closest('a');
        expect(link).not.toBeNull();
        expect(link!.getAttribute('href')).not.toContain('archived');
    });

    it('Overview Bank total fetch is unchanged', async () => {
        const payments = await setup();
        expect(payments.mock.calls[0][0]).not.toHaveProperty('includeArchived');
    });
});
