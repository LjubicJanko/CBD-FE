import { describe, expect, it, vi } from 'vitest';
import client from '../client';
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

describe('Order contact edit rules (dashboard): order service', () => {
    it('The contact edit uses the orders API', async () => {
        const saved = { id: 42, name: 'Jerseys' };
        const privatePut = vi
            .spyOn(privateClient, 'put')
            .mockResolvedValue({ data: saved });
        const publicPut = vi
            .spyOn(client, 'put')
            .mockResolvedValue({ data: {} });
        const contactInfo = {
            fullName: 'Ana Anic',
            phoneNumber: '+381 60 1234567',
            address: 'Main Street 1',
            city: 'Novi Sad',
            zipCode: '21000',
        };

        expect(await orderService.editContactInfo(42, contactInfo)).toEqual(
            saved
        );

        expect(privatePut).toHaveBeenCalledTimes(1);
        expect(privatePut).toHaveBeenCalledWith(
            '/orders/editContactInfo/42',
            contactInfo
        );
        expect(publicPut).not.toHaveBeenCalled();
    });
});
