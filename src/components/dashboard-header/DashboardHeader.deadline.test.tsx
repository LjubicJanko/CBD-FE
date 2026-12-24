import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { MEDIA, declarationsFor } from '../../test/styleRules';
import { DeadlineCounts, Order, OrderOverview } from '../../types/Order';
import DashboardHeader from './DashboardHeader.component';

const CHIP = 'Late or due soon';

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
    counts?: DeadlineCounts;
    data?: Order[];
    totalElements?: number;
    features?: string[];
    token?: string;
};

const renderDashboard = ({
    url = '/dashboard',
    counts = { late: 2, atRisk: 3 },
    data = [lateOrder],
    totalElements = 12,
    ...options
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
    const getCounts = vi
        .spyOn(orderService, 'getDeadlineCounts')
        .mockResolvedValue(counts);
    vi.spyOn(orderService, 'getOrder').mockResolvedValue(lateOrder);
    renderWithProviders(
        <OrdersProvider>
            <DashboardHeader />
            <Probe />
        </OrdersProvider>,
        { url, ...options }
    );
    return { fetch, getCounts, user: userEvent.setup() };
};

const toggle = (counts = 'Late: 2 · Due soon: 3') =>
    screen.findByRole('button', { name: counts });

const search = () => new URLSearchParams(window.location.search);

const settle = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
    });

describe('Late order warnings: dashboard toggle', () => {
    it('shows both counts and is not pressed by default', async () => {
        const { fetch } = renderDashboard();
        expect(await toggle()).toHaveAttribute('aria-pressed', 'false');
        expect(await toggle()).toBeEnabled();
        expect(fetch.mock.lastCall![0].deadlineOnly).toBeUndefined();
    });

    it.each([
        [{ late: 0, atRisk: 0 }, '/dashboard', false],
        [{ late: 1, atRisk: 0 }, '/dashboard', true],
        [{ late: 0, atRisk: 1 }, '/dashboard', true],
        [{ late: 0, atRisk: 0 }, '/dashboard?deadline=true', true],
    ])('counts %o on %s: enabled is %s', async (counts, url, enabled) => {
        renderDashboard({ counts, url });
        await settle();
        const button = await toggle(
            `Late: ${counts.late} · Due soon: ${counts.atRisk}`
        );
        expect((button as HTMLButtonElement).disabled).toBe(!enabled);
    });

    it('stays visible on phones, on a full-width row', () => {
        renderDashboard();
        expect(declarationsFor('.dashboard-header__deadline')).toMatchObject({
            'grid-area': 'deadline',
        });
        expect(
            declarationsFor('.dashboard-header__deadline', MEDIA.mobile)
        ).toEqual({ width: '100%' });
    });

    it('turning it on puts the view in the URL, on the first page with nothing selected', async () => {
        const { fetch, user } = renderDashboard();
        await user.click(
            await screen.findByRole('button', { name: 'Go to page 3' })
        );
        await waitFor(() =>
            expect(screen.getByLabelText('page')).toHaveTextContent('2')
        );
        await user.click(screen.getByRole('button', { name: 'open' }));
        await waitFor(() =>
            expect(screen.getByLabelText('selected')).toHaveTextContent('42')
        );

        await user.click(await toggle());

        expect(search().get('deadline')).toBe('true');
        await waitFor(() =>
            expect(fetch.mock.lastCall![0]).toMatchObject({
                deadlineOnly: true,
                page: 0,
            })
        );
        await waitFor(() =>
            expect(screen.getByLabelText('page')).toHaveTextContent('0')
        );
        expect(screen.getByLabelText('selected')).toHaveTextContent('none');
        expect(await toggle()).toHaveAttribute('aria-pressed', 'true');
    });

    it('turning it off resets the page and the selected order', async () => {
        const { fetch, user } = renderDashboard({
            url: '/dashboard?deadline=true',
        });
        await user.click(
            await screen.findByRole('button', { name: 'Go to page 2' })
        );
        await waitFor(() =>
            expect(screen.getByLabelText('page')).toHaveTextContent('1')
        );
        await user.click(screen.getByRole('button', { name: 'open' }));
        await waitFor(() =>
            expect(screen.getByLabelText('selected')).toHaveTextContent('42')
        );

        await user.click(await toggle());

        expect(search().has('deadline')).toBe(false);
        await waitFor(() =>
            expect(screen.getByLabelText('page')).toHaveTextContent('0')
        );
        expect(fetch.mock.lastCall![0].deadlineOnly).toBeUndefined();
        expect(screen.getByLabelText('selected')).toHaveTextContent('none');
    });

    it('removing the chip clears the selected order', async () => {
        const { user } = renderDashboard({ url: '/dashboard?deadline=true' });
        await user.click(await screen.findByRole('button', { name: 'open' }));
        await waitFor(() =>
            expect(screen.getByLabelText('selected')).toHaveTextContent('42')
        );

        await user.click(
            screen.getByRole('button', { name: `Clear: ${CHIP}` })
        );

        expect(search().has('deadline')).toBe(false);
        await waitFor(() =>
            expect(screen.getByLabelText('selected')).toHaveTextContent('none')
        );
    });

    it('ignores a deadline value other than true', async () => {
        const { fetch } = renderDashboard({ url: '/dashboard?deadline=false' });
        expect(await toggle()).toHaveAttribute('aria-pressed', 'false');
        expect(fetch.mock.lastCall![0].deadlineOnly).toBeUndefined();
    });

    it('hides the execution status chips, keeps the other filters and restores all of them', async () => {
        const { fetch, user } = renderDashboard({
            url: '/dashboard?exec-status=ACTIVE&exclude-paused=true&DESIGN=true&HIGH=true&search-term=jersey',
        });
        expect(await screen.findByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Without paused')).toBeInTheDocument();
        expect(screen.queryByText(CHIP)).not.toBeInTheDocument();

        await user.click(await toggle());

        const chip = await screen.findByText(CHIP);
        expect(screen.queryByText('Active')).not.toBeInTheDocument();
        expect(screen.queryByText('Without paused')).not.toBeInTheDocument();
        expect(screen.getByText('Design')).toBeInTheDocument();
        await waitFor(() =>
            expect(fetch.mock.lastCall![0]).toMatchObject({
                deadlineOnly: true,
                statuses: ['DESIGN'],
                priorities: ['HIGH'],
                searchTerm: 'jersey',
            })
        );
        expect(search().get('exec-status')).toBe('ACTIVE');
        expect(search().get('exclude-paused')).toBe('true');

        await user.click(
            within(chip).getByRole('button', { name: `Clear: ${CHIP}` })
        );

        expect(search().has('deadline')).toBe(false);
        expect(await screen.findByText('Active')).toBeInTheDocument();
        expect(screen.getByText('Without paused')).toBeInTheDocument();
        await waitFor(() =>
            expect(fetch.mock.lastCall![0].deadlineOnly).toBeUndefined()
        );
        expect(fetch.mock.lastCall![0].executionStatuses).toEqual(['ACTIVE']);
    });

    it.each([
        ['/dashboard?exec-status=ARCHIVED&deadline=true', 'ARCHIVED'],
        ['/dashboard?exec-status=ARCHIVED', 'ACTIVE'],
    ])(
        'after a status change empties the list on %s the execution status is %s',
        async (url, expected) => {
            const { user } = renderDashboard({
                url,
                data: [],
                totalElements: 0,
            });
            await settle();
            await user.click(screen.getByRole('button', { name: 'refresh' }));
            await settle();
            expect(search().get('exec-status')).toBe(expected);
        }
    );
});

describe('Late order warnings: overlapping list requests', () => {
    const unfilteredOrder = buildOrder({ id: 7, name: 'Unfiltered' });

    const listText = () => screen.getByLabelText('orders').textContent;
    const loadingText = () => screen.getByLabelText('loading').textContent;

    const renderControlled = async (url?: string) => {
        const view = renderDashboard({ url });
        await toggle();
        await settle();
        view.fetch.mockClear();
        view.getCounts.mockClear();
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

    it.each([
        ['the toggle', '/dashboard', () => toggle(), true],
        ['the toggle', '/dashboard?deadline=true', () => toggle(), undefined],
        [
            'the chip',
            '/dashboard?deadline=true',
            () => screen.findByRole('button', { name: `Clear: ${CHIP}` }),
            undefined,
        ],
    ])(
        'after a failed page change, %s on %s requests the first page once',
        async (_control, url, findControl, deadlineOnly) => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            const { fetch, requests, user } = await renderControlled(url);
            await user.click(
                screen.getByRole('button', { name: 'Go to page 3' })
            );
            await requests[0].fail();

            await user.click(await findControl());
            await settle();

            expect(fetch).toHaveBeenCalledTimes(2);
            expect(fetch.mock.lastCall![0].page).toBe(0);
            expect(fetch.mock.lastCall![0].deadlineOnly).toBe(deadlineOnly);
        }
    );

    it('a page response arriving after the view was turned on is ignored', async () => {
        const { fetch, getCounts, requests, user } = await renderControlled();
        await user.click(screen.getByRole('button', { name: 'Go to page 3' }));
        await user.click(await toggle());
        await settle();
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(fetch.mock.lastCall![0]).toMatchObject({
            deadlineOnly: true,
            page: 0,
        });

        await requests[1].respond([lateOrder], 1);
        await requests[0].respond([unfilteredOrder], 99);
        await settle();

        expect(listText()).toBe('Jerseys:LATE');
        expect(screen.getByLabelText('page')).toHaveTextContent('0');
        expect(screen.getByText('Total: 1')).toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(2);
        expect(getCounts).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Go to page 3' }));
        expect(fetch.mock.lastCall![0]).toMatchObject({
            deadlineOnly: true,
            page: 2,
        });
    });

    it('turning the view on and off quickly keeps the unfiltered list', async () => {
        const { getCounts, requests, user } = await renderControlled();
        await user.click(await toggle());
        await user.click(await toggle());

        await requests[1].respond([unfilteredOrder]);
        await requests[0].respond([lateOrder]);

        expect(listText()).toMatch(/^Unfiltered/);
        expect(getCounts).toHaveBeenCalledTimes(1);
    });

    it.each(['respond', 'fail'] as const)(
        'keeps loading until the newest request settles when an older one ends first (%s)',
        async (outcome) => {
            vi.spyOn(console, 'error').mockImplementation(() => {});
            const { getCounts, requests, user } = await renderControlled();
            await user.click(await toggle());
            await user.click(await toggle());

            await requests[0][outcome]([lateOrder]);
            expect(loadingText()).toBe('true');
            expect(getCounts).not.toHaveBeenCalled();

            await requests[1].respond([unfilteredOrder]);
            expect(loadingText()).toBe('false');
            expect(getCounts).toHaveBeenCalledTimes(1);
        }
    );

    it('a superseded refresh after a status change does not leave the archive view', async () => {
        const { requests, user } = await renderControlled(
            '/dashboard?exec-status=ARCHIVED'
        );
        await user.click(screen.getByRole('button', { name: 'refresh' }));
        await user.click(await toggle());

        await requests[1].respond([], 0);
        await requests[0].respond([], 0);
        await settle();

        expect(search().get('exec-status')).toBe('ARCHIVED');
        expect(search().get('deadline')).toBe('true');
        expect(loadingText()).toBe('false');
    });

    it('closing an order that is still loading stops the loading state', async () => {
        const { user } = renderDashboard();
        await toggle();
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

describe('Late order warnings: counts', () => {
    it('loads once with the dashboard and is not polled', async () => {
        const { fetch, getCounts } = renderDashboard();
        await toggle();
        await settle();
        expect(getCounts).toHaveBeenCalledTimes(1);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('reloads after a list fetch, an order response and a deletion', async () => {
        const { getCounts, user } = renderDashboard();
        await toggle();

        for (const [index, action] of ['refresh', 'ship', 'remove'].entries()) {
            const late = 10 + index;
            getCounts.mockResolvedValue({ late, atRisk: 0 });
            await user.click(screen.getByRole('button', { name: action }));
            expect(
                await toggle(`Late: ${late} · Due soon: 0`)
            ).toBeInTheDocument();
        }
        expect(getCounts).toHaveBeenCalledTimes(4);
    });

    it('an order that stops being eligible loses its marker and count at once but stays listed', async () => {
        const { fetch, getCounts, user } = renderDashboard({
            url: '/dashboard?deadline=true',
        });
        expect(await screen.findByText('Jerseys:LATE')).toBeInTheDocument();
        await toggle();
        getCounts.mockResolvedValue({ late: 1, atRisk: 3 });

        await user.click(screen.getByRole('button', { name: 'ship' }));

        expect(await toggle('Late: 1 · Due soon: 3')).toBeInTheDocument();
        expect(screen.getByText('Jerseys:null')).toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('a slow response does not overwrite a newer one', async () => {
        const { getCounts, user } = renderDashboard();
        await toggle();
        let resolveSlow: (counts: DeadlineCounts) => void = () => {};
        getCounts.mockReturnValueOnce(
            new Promise((resolve) => (resolveSlow = resolve))
        );
        getCounts.mockResolvedValueOnce({ late: 1, atRisk: 1 });

        await user.click(screen.getByRole('button', { name: 'ship' }));
        await user.click(screen.getByRole('button', { name: 'remove' }));
        await toggle('Late: 1 · Due soon: 1');
        await act(async () => resolveSlow({ late: 9, atRisk: 9 }));

        expect(await toggle('Late: 1 · Due soon: 1')).toBeInTheDocument();
    });

    it('a failed request is logged and the list still loads', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const failure = new Error('boom');
        const { getCounts } = renderDashboard();
        getCounts.mockReset().mockRejectedValue(failure);

        expect(await screen.findByText('Jerseys:LATE')).toBeInTheDocument();
        await waitFor(() => expect(logged).toHaveBeenCalledWith(failure));
        expect(await toggle('Late: 0 · Due soon: 0')).toBeDisabled();
    });

    it('reloads even when the list fetch fails', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const failure = new Error('boom');
        const { fetch, getCounts, user } = renderDashboard();
        await toggle();
        fetch.mockRejectedValue(failure);
        getCounts.mockResolvedValue({ late: 4, atRisk: 5 });

        await user.click(screen.getByRole('button', { name: 'refresh' }));

        expect(await toggle('Late: 4 · Due soon: 5')).toBeInTheDocument();
        expect(logged).toHaveBeenCalledWith(failure);
    });

    it('a failed reload keeps the last known counts', async () => {
        const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
        const failure = new Error('boom');
        const { getCounts, user } = renderDashboard();
        await toggle();
        getCounts.mockRejectedValue(failure);

        await user.click(screen.getByRole('button', { name: 'refresh' }));
        await waitFor(() => expect(logged).toHaveBeenCalledWith(failure));
        await settle();

        expect(await toggle()).toBeEnabled();
    });

    it.each([
        ['without the orders feature', { features: ['reports'] }],
        ['without a logged-in user', { token: '' }],
    ])('is not requested %s', async (_case, options) => {
        const { getCounts } = renderDashboard(options);
        await settle();
        expect(getCounts).not.toHaveBeenCalled();
    });
});
