import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersContext from '../../store/OrdersProvider/Orders.context';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import {
    MEDIA,
    declarationsFor,
    serverRenderedCss,
} from '../../test/styleRules';
import theme from '../../styles/theme';
import { OrderOverview } from '../../types/Order';
import { privileges } from '../../util/util';
import DashboardPage from './Dashboard.page';

vi.mock('./Dashboard.styles', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./Dashboard.styles')>()),
    PageScrollLock: () => <i data-testid="page-scroll-lock" />,
}));

class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const first = buildOrder({ id: 1, name: 'Alpha', trackingId: 'TRACK-1' });
const second = buildOrder({ id: 2, name: 'Bravo', trackingId: 'TRACK-2' });
const unlisted = buildOrder({ id: 9, name: 'Zulu', trackingId: 'TRACK-9' });

const Probe = () => {
    const navigate = useNavigate();
    const {
        applyOrderResponse,
        updatePaymentInOverview,
        refreshOrdersAfterStatusChange,
    } = useContext(OrdersContext);
    return (
        <>
            <button onClick={() => applyOrderResponse({ ...first, name: 'A' })}>
                probe-save
            </button>
            <button
                onClick={() =>
                    updatePaymentInOverview(1, {
                        amountLeftToPay: 100,
                        amountPaid: 100,
                        payments: [],
                    })
                }
            >
                probe-payment
            </button>
            <button onClick={() => refreshOrdersAfterStatusChange()}>
                probe-refresh
            </button>
            <button onClick={() => navigate('/dashboard?orderId=2')}>
                probe-link
            </button>
            <button onClick={() => navigate('/profile')}>probe-leave</button>
        </>
    );
};

const findOrder = async (id: number) =>
    [first, second, unlisted].find((order) => order.id === id)!;

const renderDashboard = ({
    url = '/dashboard',
    data = [first, second],
    loadOrder = findOrder,
    listReady = Promise.resolve(),
}: {
    url?: string;
    data?: (typeof first)[];
    loadOrder?: typeof findOrder;
    listReady?: Promise<void>;
} = {}) => {
    const fetch = vi
        .spyOn(orderService, 'fetchPaginated')
        .mockImplementation(async (props) => {
            await listReady;
            return buildPage({
                page: props.page,
                total: 3,
                totalElements: data.length,
                data: data as OrderOverview[],
            });
        });
    vi.spyOn(orderService, 'getOrder').mockImplementation(loadOrder);
    const view = renderWithProviders(
        <OrdersProvider>
            <DashboardPage />
            <Probe />
        </OrdersProvider>,
        {
            url,
            privileges: [
                privileges.ORDER_INFO_EDIT,
                privileges.ORDER_CANCEL,
                privileges.PAYMENT_ADD,
            ],
        }
    );
    return { ...view, fetch, user: userEvent.setup() };
};

const element = (selector: string) =>
    document.querySelector<HTMLElement>(selector)!;
const pane = () => element('.orders-pane');
const details = () => element('.details');

const card = (name: string) =>
    within(pane()).findByText(name, { selector: 'h2' });

const detailsOf = (trackingId: string) =>
    waitFor(() =>
        expect(
            within(details()).getByText(`ID: ${trackingId}`)
        ).toBeInTheDocument()
    );

const scrollable = (target: HTMLElement, scrollTop = 0) =>
    Object.defineProperty(target, 'scrollTop', {
        configurable: true,
        writable: true,
        value: scrollTop,
    });

const setWidth = (width: number) =>
    act(async () => {
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: width,
        });
        window.dispatchEvent(new Event('resize'));
    });

const rect = (top: number, bottom: number) =>
    ({
        top,
        bottom,
        height: bottom - top,
        left: 0,
        right: 0,
        width: 0,
    }) as DOMRect;

const layOut = (cardTop: number) =>
    vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
            if (this.classList.contains('orders-pane')) return rect(200, 800);
            if (this.classList.contains('order-card'))
                return rect(cardTop, cardTop + 200);
            return rect(0, 0);
        });

const nextFrames = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 60));
    });

const changeUrl = (search: string) =>
    act(async () => {
        window.history.pushState(null, '', `/dashboard${search}`);
        window.dispatchEvent(new PopStateEvent('popstate'));
    });

const pageIsLocked = () => screen.queryByTestId('page-scroll-lock') !== null;

const lockCss = async () => {
    const { PageScrollLock } =
        await vi.importActual<typeof import('./Dashboard.styles')>(
            './Dashboard.styles'
        );
    return serverRenderedCss(<PageScrollLock />);
};

beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', NoopResizeObserver);
    vi.spyOn(orderService, 'getDeadlineCounts').mockResolvedValue({
        late: 1,
        atRisk: 0,
    });
    vi.spyOn(orderService, 'getPayments').mockResolvedValue([]);
    scrollable(document.body);
    await setWidth(1280);
});

describe('Dashboard scrolling and layout: desktop', () => {
    it('the dashboard is as tall as the window below the app header', async () => {
        renderDashboard();
        await card('Alpha');

        expect(declarationsFor('.dashboard-page', MEDIA.desktop)).toMatchObject(
            {
                height: 'calc(100dvh - 100px)',
                'padding-top': '0',
                'padding-bottom': '0',
            }
        );
        expect(
            declarationsFor('.dashboard-page__body', MEDIA.desktop)
        ).toMatchObject({
            flex: '1',
            'grid-template-rows': 'minmax(0,1fr)',
        });
    });

    it('header controls are outside the scrolling orders column', async () => {
        renderDashboard();
        await card('Alpha');

        expect(element('.dashboard-header')).toBeInTheDocument();
        expect(pane().querySelector('.dashboard-header')).toBeNull();
    });

    it('the orders column scrolls beside the details panel', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(declarationsFor('.orders-pane', MEDIA.desktop)).toMatchObject({
            height: '100%',
            'overflow-y': 'auto',
        });
        expect(pane()).not.toContainElement(details());
    });

    it('tall details scroll on their own', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(declarationsFor('.details', MEDIA.desktop)).toMatchObject({
            'max-height': 'calc(100% - 16px)',
            'overflow-y': 'auto',
        });
    });

    it('gaps in the header and details panel are tightened', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(declarationsFor('.dashboard-page', MEDIA.desktop).gap).toBe(
            '16px'
        );
        const css = Array.from(document.querySelectorAll('style'))
            .map((style) => style.textContent)
            .join('');
        expect(css).toMatch(/row-gap:\s*12px/);
        expect(css).toMatch(
            /\[role='tabpanel'\]\s*>\s*div\s*\{\s*padding-top:\s*8px/
        );
    });

    it('both columns stop shrinking at 320px', async () => {
        renderDashboard();
        await card('Alpha');

        expect(
            declarationsFor('.dashboard-page__body', MEDIA.desktop)[
                'min-height'
            ]
        ).toBe('320px');
    });

    it('the orders column leaves room for the card shadow and scrollbar', async () => {
        renderDashboard();
        await card('Alpha');

        expect(declarationsFor('.orders-pane', MEDIA.desktop)).toMatchObject({
            margin: '0 -24px 0 -8px',
            padding: '4px 8px 16px',
        });
    });

    it('clicking a selected card closes it', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        await user.click(await card('Alpha'));

        await waitFor(() => expect(details()).toBeNull());
    });

    it('tabs and dialogs still work inside the details panel', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        await user.click(screen.getByRole('tab', { name: 'Payments' }));
        await user.click(screen.getByRole('button', { name: 'Add payment' }));

        expect(element('#modal-root')).not.toBeEmptyDOMElement();
    });

    it('unsaved edits are discarded when switching orders', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        await user.type(screen.getByLabelText('Order name'), ' edited');

        await user.click(await card('Bravo'));
        await detailsOf('TRACK-2');
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(screen.getByLabelText('Order name')).toHaveValue('Alpha');
    });
});

describe('Dashboard scrolling and layout: phones and tablets', () => {
    it('an opened order covers the screen under the app header', async () => {
        await setWidth(390);
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(declarationsFor('.details', MEDIA.tablet)).toMatchObject({
            position: 'fixed',
            inset: '80px 0 0',
            'z-index': '900',
            'overflow-y': 'auto',
        });
    });

    it('the list is locked while an order is open and keeps its place', async () => {
        await setWidth(390);
        const { user } = renderDashboard();
        await card('Alpha');
        document.body.scrollTop = 700;

        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        expect(pageIsLocked()).toBe(true);
        await user.click(element('.order-details__header__close-btn'));

        await waitFor(() => expect(details()).toBeNull());
        expect(pageIsLocked()).toBe(false);
        expect(document.body.scrollTop).toBe(700);
    });

    it('the lock beats the global overflow rule only below 1024px', async () => {
        const css = await lockCss();

        expect(declarationsFor(':root body', MEDIA.tablet, css).overflow).toBe(
            'hidden !important'
        );
        expect(declarationsFor(':root body', null, css)).toEqual({});
    });

    it('deleting the open order releases the lock', async () => {
        await setWidth(390);
        vi.spyOn(orderService, 'deleteOrder').mockResolvedValue(
            undefined as never
        );
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        await user.click(screen.getByRole('button', { name: 'Delete' }));
        await user.click(screen.getByRole('button', { name: 'Confirm' }));

        await waitFor(() => expect(details()).toBeNull());
        expect(pageIsLocked()).toBe(false);
    });
});

describe('Dashboard scrolling and layout: details scroll position', () => {
    it.each(['1024px or wider', 'narrower than 1024px'])(
        'the header row stays pinned (%s)',
        async (size) => {
            await setWidth(size.startsWith('narrower') ? 390 : 1280);
            const { user } = renderDashboard();
            await user.click(await card('Alpha'));
            await detailsOf('TRACK-1');

            expect(
                declarationsFor('.details .order-details__header')
            ).toMatchObject({
                position: 'sticky',
                top: '-16px',
                'background-color': theme.SECONDARY_2,
            });
        }
    );

    it('focused fields are scrolled clear of the pinned header row', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(declarationsFor('.details')['scroll-padding-top']).toBe('64px');
        expect(
            declarationsFor('.details', MEDIA.tablet)['scroll-padding-top']
        ).toBe('104px');
    });

    it('focusing a pinned header button does not move the details', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        const headerButton = '.order-details__header button';
        expect(declarationsFor(headerButton)['scroll-margin-top']).toBe(
            '-64px'
        );
        expect(
            declarationsFor(headerButton, MEDIA.tablet)['scroll-margin-top']
        ).toBe('-104px');
    });

    it('focused payment row buttons are scrolled clear of the add bar', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(
            declarationsFor('.order-payments__table button')[
                'scroll-margin-bottom'
            ]
        ).toBe('56px');
    });

    it('another order starts at the top', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        const previous = details();
        scrollable(previous, 300);

        await user.click(await card('Bravo'));
        await detailsOf('TRACK-2');

        expect(details()).not.toBe(previous);
        expect(details().scrollTop).toBe(0);
    });

    it.each(['probe-save', 'probe-payment', 'probe-refresh'])(
        'a same-order update does not move the details (%s)',
        async (update) => {
            const { user } = renderDashboard();
            await user.click(await card('Alpha'));
            await detailsOf('TRACK-1');
            const previous = details();
            scrollable(previous, 300);

            await user.click(screen.getByRole('button', { name: update }));
            await nextFrames();

            expect(details()).toBe(previous);
            expect(details().scrollTop).toBe(300);
        }
    );

    it('resizing across 1024px keeps the details and unsaved edits', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        await user.type(screen.getByLabelText('Order name'), ' edited');
        const previous = details();

        await setWidth(390);
        await setWidth(1280);

        expect(details()).toBe(previous);
        expect(screen.getByLabelText('Order name')).toHaveValue('Alpha edited');
    });

    it('the payments add button has an opaque bar at the panel edge', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        expect(
            declarationsFor('.details .order-payments__actions')
        ).toMatchObject({
            bottom: '-16px',
            'background-color': theme.SECONDARY_2,
        });
    });
});

describe('Dashboard scrolling and layout: list scroll position', () => {
    type User = ReturnType<typeof userEvent.setup>;

    it.each<[string, (user: User) => Promise<void>]>([
        [
            'page',
            (user) =>
                user.click(
                    screen.getByRole('button', { name: 'Go to page 2' })
                ),
        ],
        [
            'per-page',
            async (user) => {
                await user.click(screen.getByRole('combobox'));
                await user.click(screen.getByRole('option', { name: '10' }));
            },
        ],
        ['filter', () => changeUrl('?DESIGN=true')],
        ['sort', () => changeUrl('?sort=asc')],
        ['search', () => changeUrl('?search-term=alpha')],
        [
            'late view',
            (user) =>
                user.click(
                    screen.getByRole('button', {
                        name: 'Late: 1 · Due soon: 0',
                    })
                ),
        ],
    ])(
        'the list returns to the top when the %s changes',
        async (_control, change) => {
            const { user } = renderDashboard();
            await card('Alpha');
            scrollable(pane(), 500);

            await change(user);

            await waitFor(() => expect(pane().scrollTop).toBe(0));
        }
    );

    it('below 1024px the page returns to the top when the list changes', async () => {
        await setWidth(390);
        const { user } = renderDashboard();
        await card('Alpha');
        document.body.scrollTop = 500;

        await user.click(screen.getByRole('button', { name: 'Go to page 2' }));

        await waitFor(() => expect(document.body.scrollTop).toBe(0));
    });

    it('opening, editing and closing an order keep the list position', async () => {
        const { user } = renderDashboard();
        await card('Alpha');
        scrollable(pane(), 500);

        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        expect(pane().scrollTop).toBe(500);

        await user.click(screen.getByRole('button', { name: 'probe-save' }));
        await nextFrames();
        expect(pane().scrollTop).toBe(500);

        await user.click(element('.order-details__header__close-btn'));
        await waitFor(() => expect(details()).toBeNull());
        expect(pane().scrollTop).toBe(500);
    });

    it('a status change on page 1 keeps the list position', async () => {
        const { user, fetch } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        scrollable(pane(), 500);
        fetch.mockClear();

        await user.click(screen.getByRole('button', { name: 'probe-refresh' }));
        await nextFrames();

        expect(fetch).toHaveBeenCalled();
        expect(pane().scrollTop).toBe(500);
    });
});

describe('Dashboard scrolling and layout: notification links', () => {
    it('the card below the visible part is scrolled into view', async () => {
        layOut(1000);
        renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(pane());

        await detailsOf('TRACK-2');

        await waitFor(() => expect(pane().scrollTop).toBe(600));
        expect(document.body.scrollTop).toBe(0);
    });

    it('a repeat click for the open order reveals the card once more', async () => {
        layOut(1000);
        const { user } = renderDashboard({ url: '/dashboard?orderId=2' });
        await detailsOf('TRACK-2');
        await nextFrames();
        scrollable(pane());

        await user.click(screen.getByRole('button', { name: 'probe-link' }));
        await waitFor(() => expect(pane().scrollTop).toBe(600));

        pane().scrollTop = 0;
        await user.click(screen.getByRole('button', { name: 'probe-save' }));
        await nextFrames();
        expect(pane().scrollTop).toBe(0);
    });

    it('a card is revealed from where the column is already scrolled', async () => {
        layOut(1000);
        renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(pane(), 100);

        await detailsOf('TRACK-2');

        await waitFor(() => expect(pane().scrollTop).toBe(700));
    });

    it('a window exactly 1024px wide scrolls the orders column', async () => {
        await setWidth(1024);
        layOut(1000);
        renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(pane());

        await detailsOf('TRACK-2');

        await waitFor(() => expect(pane().scrollTop).toBe(600));
        expect(document.body.scrollTop).toBe(0);
    });

    it('the card is revealed when the list loads after the order', async () => {
        layOut(1000);
        let finishList = () => {};
        const listReady = new Promise<void>((resolve) => {
            finishList = resolve;
        });
        renderDashboard({ url: '/dashboard?orderId=2', listReady });
        scrollable(pane());
        await detailsOf('TRACK-2');
        await nextFrames();
        expect(pane().scrollTop).toBe(0);

        await act(async () => finishList());

        await waitFor(() => expect(pane().scrollTop).toBe(600));
    });

    it('reopening a linked order by hand does not scroll to it again', async () => {
        layOut(1000);
        const { user } = renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(pane());
        await detailsOf('TRACK-2');
        await waitFor(() => expect(pane().scrollTop).toBe(600));
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');
        pane().scrollTop = 0;

        await user.click(await card('Bravo'));
        await detailsOf('TRACK-2');
        await nextFrames();

        expect(pane().scrollTop).toBe(0);
    });

    it('a link that failed to load does not scroll when the order is opened later', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        layOut(1000);
        const loadOrder = vi
            .fn(findOrder)
            .mockRejectedValueOnce(new Error('boom'));
        const { user, showSnackbar } = renderDashboard({
            url: '/dashboard?orderId=2',
            loadOrder,
        });
        scrollable(pane(), 40);
        await waitFor(() => expect(showSnackbar).toHaveBeenCalled());
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        await user.click(await card('Bravo'));
        await detailsOf('TRACK-2');
        await nextFrames();

        expect(pane().scrollTop).toBe(40);
    });

    it('a visible card is not moved', async () => {
        layOut(300);
        renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(pane(), 40);

        await detailsOf('TRACK-2');
        await nextFrames();

        expect(pane().scrollTop).toBe(40);
    });

    it('below 1024px the page is scrolled to the card', async () => {
        await setWidth(390);
        layOut(2000);
        renderDashboard({ url: '/dashboard?orderId=2' });

        await detailsOf('TRACK-2');

        await waitFor(() =>
            expect(document.body.scrollTop).toBe(
                2100 - (80 + window.innerHeight) / 2
            )
        );
    });

    it('below 1024px a card under the app header is scrolled out from under it', async () => {
        await setWidth(390);
        layOut(10);
        renderDashboard({ url: '/dashboard?orderId=2' });
        scrollable(document.body, 500);

        await detailsOf('TRACK-2');

        await waitFor(() =>
            expect(document.body.scrollTop).toBe(
                500 + 110 - (80 + window.innerHeight) / 2
            )
        );
    });

    it('a history row link reveals the card and still scrolls to the row', async () => {
        layOut(1000);
        const scrollIntoView = vi.fn();
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
            configurable: true,
            value: scrollIntoView,
        });
        onTestFinished(() => {
            Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
        });
        const order = buildOrder({
            ...second,
            statusHistory: [
                {
                    id: 42,
                    status: 'DESIGN',
                    executionStatus: null,
                    closingComment: null,
                    creationTime: '2026-12-01T10:00:00',
                    user: 'marko',
                },
            ],
        });
        renderDashboard({
            url: '/dashboard?orderId=2&historyId=42',
            loadOrder: async () => order,
        });
        scrollable(pane());

        await waitFor(() => expect(pane().scrollTop).toBe(600));
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(document.body.scrollTop).toBe(0);
    });

    it('an order that is not in the list only opens its details', async () => {
        layOut(1000);
        renderDashboard({ url: '/dashboard?orderId=9' });
        scrollable(pane(), 40);

        await detailsOf('TRACK-9');
        await nextFrames();

        expect(pane().scrollTop).toBe(40);
        expect(document.querySelector('.order-card--selected')).toBeNull();
    });

    it('a link with an invalid order id keeps the open order and is removed from the URL', async () => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        await changeUrl('?orderId=abc');
        await nextFrames();

        expect(window.location.search).toBe('');
        await detailsOf('TRACK-1');
    });

    it('an empty order id is removed from the URL', async () => {
        renderDashboard({ url: '/dashboard?orderId=' });

        await card('Alpha');

        await waitFor(() => expect(window.location.search).toBe(''));
    });

    it('a URL without an order id is left alone', async () => {
        renderDashboard({ url: '/dashboard?historyId=42' });

        await card('Alpha');
        await nextFrames();

        expect(window.location.search).toBe('?historyId=42');
    });
});

describe('Dashboard scrolling and layout: keyboard, empty and failures', () => {
    it.each([
        ['orders column', '.orders-pane'],
        ['details panel', '.details'],
    ])('the %s is focusable with a visible ring', async (_area, selector) => {
        const { user } = renderDashboard();
        await user.click(await card('Alpha'));
        await detailsOf('TRACK-1');

        element(selector).focus();

        expect(element(selector)).toHaveFocus();
        expect(declarationsFor(`${selector}:focus-visible`).outline).toContain(
            '2px solid'
        );
    });

    it('the empty state is shown in the orders column', async () => {
        renderDashboard({ data: [] });

        expect(
            await within(pane()).findByAltText('no-content')
        ).toBeInTheDocument();
    });

    it('a failed order request shows the error and leaves the page unlocked', async () => {
        await setWidth(390);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const { showSnackbar } = renderDashboard({
            url: '/dashboard?orderId=2',
            loadOrder: async () => {
                throw new Error('boom');
            },
        });

        await waitFor(() =>
            expect(showSnackbar).toHaveBeenCalledWith(
                'Could not load the order.',
                'error'
            )
        );
        expect(details()).toBeNull();
        expect(pageIsLocked()).toBe(false);
    });
});
