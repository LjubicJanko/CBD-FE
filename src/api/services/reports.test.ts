import { describe, expect, it, vi } from 'vitest';
import privateClient from '../privateClient';
import reportsService from './reports';

const lastParams = () =>
    vi.mocked(privateClient.get).mock.lastCall?.[1]?.params;

const mockGet = () =>
    vi.spyOn(privateClient, 'get').mockResolvedValue({ data: {} });

describe('Payments report can include archived orders: service', () => {
    it('Service sends includeArchived only when true', async () => {
        mockGet();
        await reportsService.getPaymentsReport({ includeArchived: true });
        expect(privateClient.get).toHaveBeenLastCalledWith(
            '/reports/payments',
            expect.anything()
        );
        expect(lastParams()).toMatchObject({ includeArchived: true });
    });

    it('Service omits includeArchived by default', async () => {
        mockGet();
        await reportsService.getPaymentsReport({});
        expect(lastParams()).not.toHaveProperty('includeArchived');
    });

    it('Service omits includeArchived when false', async () => {
        mockGet();
        await reportsService.getPaymentsReport({ includeArchived: false });
        expect(lastParams()).not.toHaveProperty('includeArchived');
    });
});
