import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import privateClient from '../../api/privateClient';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { Order, OrderOverview } from '../../types/Order';
import DashboardHeader from './DashboardHeader.component';

const lateOrder = buildOrder({ deadlineStatus: 'LATE' });

const Probe = () => {
    const {
        orders,
        page,
        isLoading,
        selectedOrder,
        setSelectedOrderId,
        applyOrderResponse,
        removeOrderInOverviewList,
        refreshOrdersAfterStatusChange,
    } = useContext(OrdersContext);
    return (
        <>
            <ul aria-label="orders">
                {orders.map((row) => (
                    <li key={row.id}>{`${row.name}:${row.deadlineStatus}`}</li>
                ))}
            </ul>
            <output aria-label="page">{page}</output>
            <output aria-label="loading">{String(isLoading)}</output>
            <output aria-label="selected">{selectedOrder?.id ?? 'none'}</output>
            <button onClick={() => setSelectedOrderId(lateOrder.id)}>
                open
            </button>
            <button onClick={() => setSelectedOrderId(-1)}>close</button>
            <button
                onClick={() =>
                    applyOrderResponse({
                        ...lateOrder,
                        status: 'SHIPPED',
                        deadlineStatus: null,
                    })
                }
            >
                ship
            </button>
            <button onClick={() => removeOrderInOverviewList(lateOrder)}>
                remove
            </button>
            <button onClick={() => refreshOrdersAfterStatusChange()}>
                refresh
            </button>
        </>
    );
};

type RenderOptions = {
    url?: string;
    data?: Order[];
    totalElements?: number;
};

const renderDashboard = ({
    url = '/dashboard',
    data = [lateOrder],
    totalElements = 12,
}: RenderOptions = {}) => {
    const fetch = vi
        .spyOn(orderService, 'fetchPaginated')
        .mockImplementation(async (props) =>
            buildPage({
                page: props.page,
                total: 3,
                totalElements,
                data: data as OrderOverview[],
            })
        );
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(lateOrder);
    renderWithProviders(
        <OrdersProvider>
            <DashboardHeader />
            <Probe />
        </OrdersProvider>,
        { url }
    );
    return { fetch, user: userEvent.setup() };
};

const search = () => new URLSearchParams(window.location.search);

const settle = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
    });

const changeUrl = (query: string) =>
    act(async () => {
        window.history.pushState(null, '', `/dashboard${query}`);
        window.dispatchEvent(new PopStateEvent('popstate'));
    });

const loaded = () => screen.findByText('Jerseys:LATE');

describe('Dashboard header: no late view', () => {
    it.each([390, 800, 1280])(
        'has no late button or late chip at %i pixels',
        async (width) => {
            window.innerWidth = width;
            renderDashboard({ url: '/dashboard?deadline=true' });
            await loaded();

            expect(
                screen.queryByRole('button', { name: /late|due soon/i })
            ).not.toBeInTheDocument();
            expect(
                screen.queryByText(/late or due soon/i)
            ).not.toBeInTheDocument();
        }
    );

    it('shows the execution status chips that follow the URL filters', async () => {
        renderDashboard({
            url: '/dashboard?exec-status=ACTIVE&exclude-paused=true&deadline=true',
        });

        expect(await screen.findByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Without paused')).toBeInTheDocument();
    });

    it('a bookmarked late view shows the normal list and keeps the URL', async () => {
        const { fetch } = renderDashboard({ url: '/dashboard?deadline=true' });
        await loaded();

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch.mock.lastCall![0]).not.toHaveProperty('deadlineOnly');
        expect(fetch.mock.lastCall![0].executionStatuses).toEqual([
            'ACTIVE',
            'PAUSED',
        ]);
        expect(search().get('deadline')).toBe('true');
    });

    it.each(['ARCHIVED', 'ARCHIVED&deadline=true'])(
        'a status change that empties the list leaves the archive view (%s)',
        async (query) => {
            const { user } = renderDashboard({
                url: `/dashboard?exec-status=${query}`,
                data: [],
                totalElements: 0,
            });
            await settle();
            await user.click(screen.getByRole('button', { name: 'refresh' }));
            await settle();
            expect(search().get('exec-status')).toBe('ACTIVE');
        }
    );

    it('never asks for deadline counts or a deadline-only list', async () => {
        const get = vi
            .spyOn(privateClient, 'get')
            .mockResolvedValue({ data: buildPage({ data: [lateOrder] }) });
        renderWithProviders(
            <OrdersProvider>
                <DashboardHeader />
                <Probe />
            </OrdersProvider>,
            { url: '/dashboard?deadline=true' }
        );
        const user = userEvent.setup();
        await loaded();

        for (const name of ['ship', 'remove', 'refresh']) {
            await user.click(screen.getByRole('button', { name }));
            await settle();
        }

        expect(get.mock.calls.map(([url]) => url)).toEqual([
            '/orders/fetchPageable',
            '/orders/fetchPageable',
        ]);
        for (const [, config] of get.mock.calls) {
            const serialize = config!.paramsSerializer as (
                params: unknown
            ) => string;
            expect(serialize(config!.params)).not.toContain('deadlineOnly');
        }
    });
});

describe('Dashboard header: overlapping list requests', () => {
    const unfilteredOrder = buildOrder({ id: 7, name: 'Unfiltered' });

    const listText = () => screen.getByLabelText('orders').textContent;
    const loadingText = () => screen.getByLabelText('loading').textContent;

    const renderControlled = async (url?: string) => {
        const view = renderDashboard({ url });
        await loaded();
        await settle();
        view.fetch.mockClear();
        const requests: {
            respond: (data: Order[], totalElements?: number) => Promise<void>;
            fail: () => Promise<void>;
        }[] = [];
        view.fetch.mockImplementation(
            (props) =>
                new Promise((resolve, reject) => {
                    requests.push({
                        respond: (data, totalElements = 12) =>
                            act(async () =>
                                resolve(
                                    buildPage({
                                        page: props.page,
                                        total: 3,
                                        totalElements,
                                        data: data as OrderOverview[],
                                    })
                                )
                            ),
                        fail: () => act(async () => reject(new Error('boom'))),
                    });
                })
        );
        return { ...view, requests };
    };

    const goToPage = (user: ReturnType<typeof userEvent.setup>, name: string) =>
        user.click(screen.getByRole('button', { name }));

    it('after a failed page change, going back requests the first page once', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { fetch, requests, user } = await renderControlled();
        await goToPage(user, 'Go to page 3');
        await requests[0].fail();

        await goToPage(user, 'Go to page 1');
        await settle();

        expect(fetch).toHaveBeenCalledTimes(2);
        expect(fetch.mock.lastCall![0].page).toBe(0);
    });

    it('a page response arriving after a newer page was chosen is ignored', async () => {
        const { fetch, requests, user } = await renderControlled();
        await goToPage(user, 'Go to page 3');
        await goToPage(user, 'Go to page 2');
        await settle();
        expect(fetch).toHaveBeenCalledTimes(2);

        await requests[1].respond([lateOrder], 1);
        await requests[0].respond([unfilteredOrder], 99);
        await settle();

        expect(listText()).toBe('Jerseys:LATE');
        expect(screen.getByLabelText('page')).toHaveTextContent('1');
        expect(screen.getByText('Total: 1')).toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('changing a filter and changing it back keeps the newest list', async () => {
        const { requests } = await renderControlled();
        await changeUrl('?DESIGN=true');
        await changeUrl('');

        await requests[1].respond([unfilteredOrder]);
        await requests[0].respond([lateOrder]);

        expect(listText()).toMatch(/^Unfiltered/);
    });

    it.each(['respond', 'fail'] as const)(
        'keeps loading until the newest request settles when an older one ends first (%s)',
        async (outcome) => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            const { requests } = await renderControlled();
            await changeUrl('?DESIGN=true');
            await changeUrl('');

            await requests[0][outcome]([lateOrder]);
            expect(loadingText()).toBe('true');

            await requests[1].respond([unfilteredOrder]);
            expect(loadingText()).toBe('false');
        }
    );

    it('a superseded refresh after a status change does not leave the archive view', async () => {
        const { requests, user } = await renderControlled(
            '/dashboard?exec-status=ARCHIVED'
        );
        await user.click(screen.getByRole('button', { name: 'refresh' }));
        await changeUrl('?exec-status=ARCHIVED&DESIGN=true');

        await requests[1].respond([], 0);
        await requests[0].respond([], 0);
        await settle();

        expect(search().get('exec-status')).toBe('ARCHIVED');
        expect(loadingText()).toBe('false');
    });

    it('closing an order that is still loading stops the loading state', async () => {
        const { user } = renderDashboard();
        await loaded();
        await settle();
        vi.spyOn(orderService, 'getOrder').mockReturnValue(
            new Promise(() => {})
        );
        await user.click(screen.getByRole('button', { name: 'open' }));
        expect(loadingText()).toBe('true');

        await user.click(screen.getByRole('button', { name: 'close' }));

        expect(loadingText()).toBe('false');
    });
});
