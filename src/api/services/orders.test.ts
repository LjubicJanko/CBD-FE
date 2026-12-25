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

describe('Order service: paginated list request', () => {
    it('sends the filters and nothing about deadlines', async () => {
        const query = await requestedQuery({
            statuses: ['DESIGN'],
            priorities: ['HIGH'],
            searchTerm: 'jersey',
        });
        expect(query.get('statuses')).toBe('DESIGN');
        expect(query.get('priorities')).toBe('HIGH');
        expect(query.get('searchTerm')).toBe('jersey');
        expect([...query.keys()]).not.toContain('deadlineOnly');
    });
});
