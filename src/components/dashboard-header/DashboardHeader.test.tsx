import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import privateClient from '../../api/privateClient';
import { FetchPaginatedProps } from '../../api/services/orders';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { OrderOverview } from '../../types/Order';
import { privileges } from '../../util/util';
import OrderDetails from '../order-details/OrderDetails.component';
import DashboardHeader from './DashboardHeader.component';

const ACTIVE_AND_PAUSED = ['ACTIVE', 'PAUSED'];
const ACTIVE_ONLY = ['ACTIVE'];

// Server stand-in: 12 orders including paused ones, 8 without them.
const mockFetchPaginated = (
    totals: { withPaused: number; withoutPaused: number } = {
        withPaused: 12,
        withoutPaused: 8,
    },
    data: OrderOverview[] = []
) =>
    vi
        .spyOn(orderService, 'fetchPaginated')
        .mockImplementation(async (props: FetchPaginatedProps) => {
            const perPage = props.perPage ?? 5;
            const totalElements = props.executionStatuses?.includes('PAUSED')
                ? totals.withPaused
                : totals.withoutPaused;
            return buildPage({
                page: props.page ?? 0,
                perPage,
                total: Math.ceil(totalElements / perPage),
                totalElements,
                data,
            });
        });

const lastRequest = (fetch: ReturnType<typeof mockFetchPaginated>) =>
    fetch.mock.calls[fetch.mock.calls.length - 1][0];

const renderDashboard = (url = '/dashboard') => {
    const fetch = mockFetchPaginated();
    const user = userEvent.setup();
    const view = renderWithProviders(
        <OrdersProvider>
            <DashboardHeader />
        </OrdersProvider>,
        { url }
    );
    return { fetch, user, ...view };
};

const openFilters = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: 'Apply filters' }));
    return screen.findByRole('button', { name: 'Apply' });
};

const pausedCheckbox = () =>
    screen.queryByRole('checkbox', { name: 'Include paused orders' });

const goToPage = async (
    user: ReturnType<typeof userEvent.setup>,
    page: number
) => {
    await user.click(
        await screen.findByRole('button', { name: `Go to page ${page}` })
    );
};

const search = () => new URLSearchParams(window.location.search);

describe('Active orders management: include paused orders filter', () => {
    it('Paused orders are included by default in the Active view', async () => {
        const { fetch, user } = renderDashboard();

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(lastRequest(fetch).executionStatuses).toEqual(ACTIVE_AND_PAUSED);
        expect(screen.queryByText('Without paused')).not.toBeInTheDocument();

        await openFilters(user);
        expect(pausedCheckbox()).toBeChecked();
    });

    it('Unchecking the checkbox hides paused orders', async () => {
        const { fetch, user } = renderDashboard();
        expect(await screen.findByText('Total: 12')).toBeInTheDocument();
        await goToPage(user, 3);
        await waitFor(() => expect(lastRequest(fetch).page).toBe(2));

        await openFilters(user);
        await user.click(pausedCheckbox()!);
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(search().get('exclude-paused')).toBe('true');
        await waitFor(() =>
            expect(lastRequest(fetch).executionStatuses).toEqual(ACTIVE_ONLY)
        );
        expect(lastRequest(fetch).page).toBe(0);
        expect(screen.getByRole('button', { name: 'page 1' })).toHaveClass(
            'Mui-selected'
        );
        expect(screen.getByText('Without paused')).toBeInTheDocument();
        // 8 orders without paused ones, 5 per page.
        expect(await screen.findByText('Total: 8')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Go to page 2' })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Go to page 3' })
        ).not.toBeInTheDocument();
    });

    it('Loading a URL with exclude-paused restores the unchecked state', async () => {
        const { fetch, user } = renderDashboard(
            '/dashboard?exclude-paused=true'
        );

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(lastRequest(fetch).executionStatuses).toEqual(ACTIVE_ONLY);
        await openFilters(user);
        expect(pausedCheckbox()).not.toBeChecked();
    });

    it('Re-checking the checkbox removes the URL param', async () => {
        const { fetch, user } = renderDashboard(
            '/dashboard?exclude-paused=true'
        );
        await openFilters(user);

        await user.click(pausedCheckbox()!);
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(search().has('exclude-paused')).toBe(false);
        await waitFor(() =>
            expect(lastRequest(fetch).executionStatuses).toEqual(
                ACTIVE_AND_PAUSED
            )
        );
    });

    it('Removing the chip includes paused orders again', async () => {
        const { fetch, user } = renderDashboard(
            '/dashboard?exclude-paused=true'
        );
        await goToPage(user, 2);
        await waitFor(() => expect(lastRequest(fetch).page).toBe(1));

        const chip = screen.getByText('Without paused');
        await user.click(
            within(chip).getByRole('button', { name: 'Include paused orders' })
        );

        expect(search().has('exclude-paused')).toBe(false);
        await waitFor(() =>
            expect(lastRequest(fetch).executionStatuses).toEqual(
                ACTIVE_AND_PAUSED
            )
        );
        expect(lastRequest(fetch).page).toBe(0);
        expect(screen.queryByText('Without paused')).not.toBeInTheDocument();
    });

    it('Clear re-checks the paused checkbox', async () => {
        const { user } = renderDashboard('/dashboard?exclude-paused=true');
        await openFilters(user);

        await user.click(screen.getByRole('button', { name: 'Clear' }));
        expect(pausedCheckbox()).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(search().has('exclude-paused')).toBe(false);
    });

    it('Switching away from the Active view removes the URL param', async () => {
        const { user } = renderDashboard('/dashboard?exclude-paused=true');
        await openFilters(user);

        await user.click(screen.getByRole('radio', { name: 'All Orders' }));
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        expect(search().get('exec-status')).toBe('ALL');
        expect(search().has('exclude-paused')).toBe(false);
    });

    it.each([
        {
            view: 'All',
            execStatus: 'ALL',
            statuses: ['ACTIVE', 'PAUSED', 'ARCHIVED', 'CANCELED'],
        },
        {
            view: 'Archived',
            execStatus: 'ARCHIVED',
            statuses: ['ARCHIVED', 'CANCELED'],
        },
    ])(
        'The paused checkbox only applies to the Active view ($view)',
        async ({ execStatus, statuses }) => {
            const { fetch, user } = renderDashboard(
                `/dashboard?exec-status=${execStatus}&exclude-paused=true`
            );

            await waitFor(() => expect(fetch).toHaveBeenCalled());
            expect(lastRequest(fetch).executionStatuses).toEqual(statuses);
            expect(
                screen.queryByText('Without paused')
            ).not.toBeInTheDocument();
            await openFilters(user);
            expect(pausedCheckbox()).not.toBeInTheDocument();
        }
    );

    it('Pausing an order while paused orders are hidden', async () => {
        const order = buildOrder({ executionStatus: 'ACTIVE' });
        let paused = false;
        vi.spyOn(orderService, 'getOrder').mockResolvedValue(order);
        vi.spyOn(privateClient, 'put').mockImplementation(async () => {
            paused = true;
            return {
                data: { ...order, executionStatus: 'PAUSED', plannedEndingDate: null },
            };
        });
        const fetch = vi
            .spyOn(orderService, 'fetchPaginated')
            .mockImplementation(async () =>
                buildPage(
                    paused
                        ? { total: 0, totalElements: 0, data: [] }
                        : { total: 1, totalElements: 1, data: [order] }
                )
            );

        const OpenOrder = () => {
            const { setSelectedOrderId } = useContext(OrdersContext);
            useEffect(() => setSelectedOrderId(order.id), [setSelectedOrderId]);
            return null;
        };
        const OrderNames = () => {
            const { orders } = useContext(OrdersContext);
            return (
                <ul aria-label="orders">
                    {orders.map((row) => (
                        <li key={row.id}>{row.name}</li>
                    ))}
                </ul>
            );
        };
        const user = userEvent.setup();
        renderWithProviders(
            <OrdersProvider>
                <DashboardHeader />
                <OrderNames />
                <OpenOrder />
                <OrderDetails />
            </OrdersProvider>,
            {
                url: '/dashboard?exclude-paused=true',
                privileges: [privileges.ORDER_PAUSE],
            }
        );
        expect(await screen.findByText('Total: 1')).toBeInTheDocument();
        const list = screen.getByRole('list', { name: 'orders' });
        expect(within(list).getByText('Jerseys')).toBeInTheDocument();

        await user.click(await screen.findByRole('button', { name: 'Pause' }));
        await user.type(
            screen.getByRole('textbox', { name: 'Comment' }),
            'waiting for fabric'
        );
        await user.click(screen.getByRole('button', { name: 'Confirm' }));

        expect(await screen.findByText('Total: 0')).toBeInTheDocument();
        expect(lastRequest(fetch).executionStatuses).toEqual(ACTIVE_ONLY);
        expect(within(list).queryByText('Jerseys')).not.toBeInTheDocument();
        // The details panel of the paused order stays open.
        expect(screen.getByText('Tracking ID: TRACK-42')).toBeInTheDocument();
        expect(screen.getByText('PAUSED')).toBeInTheDocument();
    });
});

const perPageSelect = () => screen.getByRole('combobox', { name: /per page/i });

describe('Active orders management: page size', () => {
    it('Default page size is 5', async () => {
        const { fetch, user } = renderDashboard();

        await waitFor(() => expect(fetch).toHaveBeenCalled());
        expect(lastRequest(fetch).perPage).toBe(5);
        expect(perPageSelect()).toHaveTextContent('5');

        await user.click(perPageSelect());
        const options = within(await screen.findByRole('listbox')).getAllByRole(
            'option'
        );
        expect(options.map((option) => option.textContent)).toEqual([
            '5',
            '10',
            '20',
        ]);
    });

    it('Changing the page size is remembered and resets to page 1', async () => {
        const { fetch, user, unmount } = renderDashboard();
        await goToPage(user, 3);
        await waitFor(() => expect(lastRequest(fetch).page).toBe(2));

        await user.click(perPageSelect());
        await user.click(await screen.findByRole('option', { name: '20' }));

        await waitFor(() => expect(lastRequest(fetch).perPage).toBe(20));
        expect(lastRequest(fetch).page).toBe(0);
        expect(localStorage.getItem('ordersPerPage')).toBe('20');

        // "Reload": a fresh provider reads the stored size.
        unmount();
        const { fetch: fetchAfterReload } = renderDashboard();
        await waitFor(() => expect(fetchAfterReload).toHaveBeenCalled());
        expect(lastRequest(fetchAfterReload).perPage).toBe(20);
        expect(perPageSelect()).toHaveTextContent('20');
    });

    it.each(['7', '0', '500', 'abc'])(
        'Invalid stored page size falls back to 5 (%s)',
        async (stored) => {
            localStorage.setItem('ordersPerPage', stored);

            const { fetch } = renderDashboard();

            await waitFor(() => expect(fetch).toHaveBeenCalled());
            expect(lastRequest(fetch).perPage).toBe(5);
            expect(perPageSelect()).toHaveTextContent('5');
        }
    );

    it('Changing any filter resets to page 1', async () => {
        const { fetch, user } = renderDashboard();
        await goToPage(user, 2);
        await waitFor(() => expect(lastRequest(fetch).page).toBe(1));

        await openFilters(user);
        await user.click(screen.getByText('Design'));
        await user.click(screen.getByRole('button', { name: 'Apply' }));

        await waitFor(() =>
            expect(lastRequest(fetch).statuses).toEqual(['DESIGN'])
        );
        expect(lastRequest(fetch).page).toBe(0);
    });
});
