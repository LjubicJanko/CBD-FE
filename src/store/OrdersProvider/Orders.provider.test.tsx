import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import useQueryParams from '../../hooks/useQueryParams';
import { buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import OrdersProvider from './Orders.provider';

const QueryParamButtons = () => {
    const { setQParam, removeQParam } = useQueryParams();
    return (
        <>
            <button onClick={() => setQParam('orderId', '42')}>
                add order link
            </button>
            <button onClick={() => removeQParam('orderId')}>
                remove order link
            </button>
            <button onClick={() => setQParam('search-term', 'jersey')}>
                search
            </button>
        </>
    );
};

const settle = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
    });

describe('Orders list: refetching on query param changes', () => {
    it('refetches for a filter but not for the orderId deep link', async () => {
        vi.spyOn(orderService, 'getDeadlineCounts').mockResolvedValue({
            late: 0,
            atRisk: 0,
        });
        const fetch = vi
            .spyOn(orderService, 'fetchPaginated')
            .mockResolvedValue(buildPage());
        const user = userEvent.setup();
        renderWithProviders(
            <OrdersProvider>
                <QueryParamButtons />
            </OrdersProvider>,
            { url: '/dashboard' }
        );
        await settle();
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole('button', { name: 'add order link' })
        );
        await settle();
        expect(window.location.search).toBe('?orderId=42');
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(
            screen.getByRole('button', { name: 'remove order link' })
        );
        await settle();
        expect(window.location.search).toBe('');
        expect(fetch).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'search' }));
        await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
        expect(fetch.mock.lastCall![0].searchTerm).toBe('jersey');
    });
});
