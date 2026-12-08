import { useContext, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import OrdersContext from '../store/OrdersProvider/Orders.context';
import useQueryParams from './useQueryParams';
import { useSnackbar } from './useSnackbar';

const ORDER_ID_PARAM = 'orderId';
const HISTORY_ID_PARAM = 'historyId';

const parseOrderId = (value: string | undefined): number | null => {
    if (!value || !/^\d+$/.test(value)) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

/**
 * Opens `/dashboard?orderId=<id>[&historyId=<id>]`: reads the ids whenever the
 * link appears (on mount, or when a notification navigates here while the
 * dashboard is already open), loads only that order through the context's
 * single-order fetch, and removes the params so a refresh or later filter
 * change doesn't re-open it. A `historyId` asks the order's history tab to
 * reveal that row.
 */
export const useOrderDeepLink = () => {
    const { t } = useTranslation();
    const { params, removeMultipleQParams } = useQueryParams();
    const { setSelectedOrderId, setLinkedHistoryId, selectedOrderError } =
        useContext(OrdersContext);
    const { showSnackbar } = useSnackbar();

    const linkedOrderIdRef = useRef<number | null>(null);

    useEffect(() => {
        if (!(ORDER_ID_PARAM in params)) return;
        const orderId = parseOrderId(params[ORDER_ID_PARAM]);
        const historyId = parseOrderId(params[HISTORY_ID_PARAM]);
        removeMultipleQParams([ORDER_ID_PARAM, HISTORY_ID_PARAM]);
        if (orderId === null) return;
        linkedOrderIdRef.current = orderId;
        setLinkedHistoryId(historyId);
        setSelectedOrderId(orderId);
        // Re-run only when a new link shows up; the setters are stable.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params[ORDER_ID_PARAM], params[HISTORY_ID_PARAM]]);

    useEffect(() => {
        if (
            !selectedOrderError ||
            selectedOrderError.orderId !== linkedOrderIdRef.current
        ) {
            return;
        }
        linkedOrderIdRef.current = null;
        setLinkedHistoryId(null);
        showSnackbar(
            t(
                selectedOrderError.status === 404
                    ? 'order-link-not-found'
                    : 'order-load-failed'
            ),
            'error'
        );
    }, [selectedOrderError, setLinkedHistoryId, showSnackbar, t]);
};
