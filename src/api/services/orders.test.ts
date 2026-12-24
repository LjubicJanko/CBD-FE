import { describe, expect, it, vi } from 'vitest';
import privateClient from '../privateClient';
import orderService, { FetchPaginatedProps } from './orders';

const requestedQuery = async (props: FetchPaginatedProps) => {
    const get = vi.spyOn(privateClient, 'get').mockResolvedValue({ data: {} });
    await orderService.fetchPaginated(props);
    const config = get.mock.lastCall![1]!;
    const serialize = config.paramsSerializer as (params: unknown) => string;
    return new URLSearchParams(serialize(config.params));
};

describe('Late order warnings: order service', () => {
    it('sends deadlineOnly together with the other filters', async () => {
        const query = await requestedQuery({
            deadlineOnly: true,
            statuses: ['DESIGN'],
            priorities: ['HIGH'],
            searchTerm: 'jersey',
        });
        expect(query.get('deadlineOnly')).toBe('true');
        expect(query.get('statuses')).toBe('DESIGN');
        expect(query.get('priorities')).toBe('HIGH');
        expect(query.get('searchTerm')).toBe('jersey');
    });

    it.each([undefined, false])(
        'omits deadlineOnly when it is %s',
        async (deadlineOnly) => {
            const query = await requestedQuery({ deadlineOnly });
            expect(query.has('deadlineOnly')).toBe(false);
        }
    );

    it('reads the deadline counts', async () => {
        const get = vi
            .spyOn(privateClient, 'get')
            .mockResolvedValue({ data: { late: 2, atRisk: 3 } });
        expect(await orderService.getDeadlineCounts()).toEqual({
            late: 2,
            atRisk: 3,
        });
        expect(get).toHaveBeenCalledWith('/orders/deadlineCounts');
    });
});
