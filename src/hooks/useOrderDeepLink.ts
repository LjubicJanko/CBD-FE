import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import OrdersContext from '../store/OrdersProvider/Orders.context';
import useQueryParams from './useQueryParams';
import { useSnackbar } from './useSnackbar';

const ORDER_ID_PARAM = 'orderId';
const HISTORY_ID_PARAM = 'historyId';

export type OrderLinkActivation = { orderId: number };

const parseOrderId = (value: string | undefined): number | null => {
    if (!value || !/^\d+$/.test(value)) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export const useOrderDeepLink = () => {
    const { t } = useTranslation();
    const { params, removeMultipleQParams } = useQueryParams();
    const { setSelectedOrderId, setLinkedHistoryId, selectedOrderError } =
        useContext(OrdersContext);
    const { showSnackbar } = useSnackbar();

    const linkedOrderIdRef = useRef<number | null>(null);
    const [activation, setActivation] = useState<OrderLinkActivation | null>(
        null
    );

    const orderIdParam: string | undefined = params[ORDER_ID_PARAM];
    const historyIdParam: string | undefined = params[HISTORY_ID_PARAM];

    useEffect(() => {
        if (orderIdParam === undefined) return;
        const orderId = parseOrderId(orderIdParam);
        const historyId = parseOrderId(historyIdParam);
        removeMultipleQParams([ORDER_ID_PARAM, HISTORY_ID_PARAM]);
        if (orderId === null) return;
        linkedOrderIdRef.current = orderId;
        setLinkedHistoryId(historyId);
        setSelectedOrderId(orderId);
        setActivation({ orderId });
    }, [
        orderIdParam,
        historyIdParam,
        removeMultipleQParams,
        setLinkedHistoryId,
        setSelectedOrderId,
    ]);

    useEffect(() => {
        if (
            !selectedOrderError ||
            selectedOrderError.orderId !== linkedOrderIdRef.current
        ) {
            return;
        }
        linkedOrderIdRef.current = null;
        setLinkedHistoryId(null);
        setActivation(null);
        showSnackbar(
            t(
                selectedOrderError.status === 404
                    ? 'order-link-not-found'
                    : 'order-load-failed'
            ),
            'error'
        );
    }, [selectedOrderError, setLinkedHistoryId, showSnackbar, t]);

    return activation;
};
