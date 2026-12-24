import { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import OrdersContext from '../store/OrdersProvider/Orders.context';
import { mMin } from '../util/breakpoints';
import { APP_HEADER_HEIGHT } from '../util/layout';
import { OrderLinkActivation } from './useOrderDeepLink';
import useQueryParams from './useQueryParams';
import { useStableOrderFilterParams } from './useStableOrderFilterParams';

const getListScroller = (pane: HTMLElement) =>
    window.innerWidth >= mMin ? pane : document.body;

const revealCard = (pane: HTMLElement, card: Element) => {
    const scroller = getListScroller(pane);
    const view =
        scroller === pane
            ? pane.getBoundingClientRect()
            : { top: APP_HEADER_HEIGHT, bottom: window.innerHeight };
    const { top, bottom } = card.getBoundingClientRect();
    if (top >= view.top && bottom <= view.bottom) return;
    scroller.scrollTop += (top + bottom - view.top - view.bottom) / 2;
};

export const useOrdersPaneScroll = (activation: OrderLinkActivation | null) => {
    const paneRef = useRef<HTMLDivElement>(null);
    const revealedRef = useRef<OrderLinkActivation | null>(null);
    const { params } = useQueryParams();
    const filterParams = useStableOrderFilterParams(params);
    const { page, perPage, isLoading, selectedOrder } =
        useContext(OrdersContext);

    useLayoutEffect(() => {
        if (paneRef.current) getListScroller(paneRef.current).scrollTop = 0;
    }, [filterParams, page, perPage]);

    useEffect(() => {
        if (
            !activation ||
            activation === revealedRef.current ||
            isLoading ||
            selectedOrder?.id !== activation.orderId
        ) {
            return;
        }
        const frame = requestAnimationFrame(() => {
            revealedRef.current = activation;
            const pane = paneRef.current;
            const card = pane?.querySelector('.order-card--selected');
            if (pane && card) revealCard(pane, card);
        });
        return () => cancelAnimationFrame(frame);
    }, [activation, isLoading, selectedOrder?.id]);

    return paneRef;
};
