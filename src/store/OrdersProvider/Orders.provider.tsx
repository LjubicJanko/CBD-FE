import {
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { orderService } from '../../api';
import useQueryParams from '../../hooks/useQueryParams';
import { useHasFeature } from '../../hooks/useFeatures';
import { useIsCompanyAdmin } from '../../hooks/useRole';
import { useStableOrderFilterParams } from '../../hooks/useStableOrderFilterParams';
import {
  DeadlineCounts,
  Order,
  OrderMutationResponse,
  OrderOverview,
  orderPriorityArray,
  orderStatusArray,
} from '../../types/Order';
import AuthContext from '../AuthProvider/Auth.context';
import OrdersContext, { SelectedOrderError } from './Orders.context';
import axios from 'axios';
import {
  DEFAULT_ORDERS_PER_PAGE,
  ORDERS_PER_PAGE_OPTIONS,
  Q_PARAM,
} from '../../util/constants';
import { Feature } from '../../util/features';
import localStorageService from '../../services/localStorage.service';
import {
  SortCriteriaType,
  SortType,
} from '../../components/modals/filters/FiltersModal.component';
import { UpdatePaymentsResponse } from '../../types/Payment';

const mergeOrderResponse = (
  previous:
    | Partial<
        Pick<
          Order,
          'amountPaid' | 'payments' | 'note' | 'internalNote' | 'printFilesUrl'
        >
      >
    | undefined,
  response: OrderMutationResponse,
  isAdmin: boolean
): Order => {
  const merged: Order = {
    ...response,
    amountPaid: response.amountPaid ?? previous?.amountPaid ?? 0,
    payments: response.payments ?? previous?.payments,
    printFilesUrl:
      response.printFilesUrl === undefined
        ? previous?.printFilesUrl
        : response.printFilesUrl,
  };
  if (!isAdmin) return merged;
  return {
    ...merged,
    note:
      response.note === undefined ? previous?.note : (response.note ?? ''),
    internalNote:
      response.internalNote === undefined
        ? previous?.internalNote
        : (response.internalNote ?? false),
  };
};

const getStoredPerPage = () => {
  const stored = Number(localStorageService.ordersPerPage);
  return ORDERS_PER_PAGE_OPTIONS.includes(stored)
    ? stored
    : DEFAULT_ORDERS_PER_PAGE;
};

const getExecutionStatuses = (params: Record<string, string>) => {
  switch (params[Q_PARAM.EXECUTION_STATUS]) {
    case 'ALL':
      return ['ACTIVE', 'PAUSED', 'ARCHIVED', 'CANCELED'];
    case 'ARCHIVED':
      return ['ARCHIVED', 'CANCELED'];
    default:
      return Q_PARAM.EXCLUDE_PAUSED in params
        ? ['ACTIVE']
        : ['ACTIVE', 'PAUSED'];
  }
};

const OrdersProvider: React.FC<PropsWithChildren> = (props) => {
  const { children } = props;
  const { params: queryParams, setQParam } = useQueryParams();
  const isAdmin = useIsCompanyAdmin();
  const { token } = useContext(AuthContext);
  const hasOrdersFeature = useHasFeature(Feature.ORDERS);
  const canLoadDeadlineCounts = !!token && hasOrdersFeature;

  const params = useStableOrderFilterParams(queryParams);
  const isDeadlineView = params[Q_PARAM.DEADLINE] === 'true';

  const [orders, setOrders] = useState<OrderOverview[]>([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [isSelectedOrderLoading, setIsSelectedOrderLoading] = useState(false);
  const isLoading = isListLoading || isSelectedOrderLoading;

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number>(-1);
  const [linkedHistoryId, setLinkedHistoryId] = useState<number | null>(null);
  const [selectedOrderError, setSelectedOrderError] =
    useState<SelectedOrderError | null>(null);

  const [page, setPage] = useState(0);
  const lastPageValueRef = useRef<number>(page);
  const [total, setTotal] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [deadlineCounts, setDeadlineCounts] = useState<DeadlineCounts>({
    late: 0,
    atRisk: 0,
  });
  const [perPage, setPerPageState] = useState(getStoredPerPage);

  const selectedOrderIdRef = useRef<number>(-1);
  const orderVersionRef = useRef(0);
  const paymentsVersionRef = useRef(0);
  const ordersRequestRef = useRef(0);
  const deadlineCountsRequestRef = useRef(0);

  const refreshDeadlineCounts = useCallback(async () => {
    if (!canLoadDeadlineCounts) return;
    deadlineCountsRequestRef.current += 1;
    const request = deadlineCountsRequestRef.current;
    try {
      const counts = await orderService.getDeadlineCounts();
      if (request === deadlineCountsRequestRef.current)
        setDeadlineCounts(counts);
    } catch (error) {
      console.error(error);
    }
  }, [canLoadDeadlineCounts]);

  const mapOrderToOverview = useCallback((order: Order) => {
    const shippedHistoryStatus = order.statusHistory?.find(
      (x) => x.status === 'SHIPPED'
    );
    return {
      ...order,
      ...(shippedHistoryStatus && {
        postalCode: shippedHistoryStatus.postalCode,
        postalService: shippedHistoryStatus.postalService,
      }),
    };
  }, []);

  const mergeOrderIntoState = useCallback(
    (response: OrderMutationResponse, replaceSelected: boolean) => {
      setSelectedOrder((old) => {
        if (old?.id === response.id)
          return mergeOrderResponse(old, response, isAdmin);
        return replaceSelected
          ? mergeOrderResponse(undefined, response, isAdmin)
          : old;
      });
      setOrders((old) =>
        old.map((row) =>
          row.id === response.id
            ? mapOrderToOverview(
                mergeOrderResponse(
                  row as OrderOverview & Partial<Order>,
                  response,
                  isAdmin
                )
              )
            : row
        )
      );
    },
    [isAdmin, mapOrderToOverview]
  );

  const applyOrderResponse = useCallback(
    (response: OrderMutationResponse) => {
      orderVersionRef.current += 1;
      mergeOrderIntoState(response, false);
      refreshDeadlineCounts();
    },
    [mergeOrderIntoState, refreshDeadlineCounts]
  );

  const updatePaymentInOverview = useCallback(
    (orderId: number, paymentResponse: UpdatePaymentsResponse) => {
      orderVersionRef.current += 1;
      paymentsVersionRef.current += 1;

      setOrders((old) =>
        old.map((order) =>
          order.id === orderId
            ? {
                ...order,
                amountLeftToPay: paymentResponse.amountLeftToPay,
                amountPaid: paymentResponse.amountPaid,
                payments: paymentResponse.payments,
              }
            : order
        )
      );
      setSelectedOrder((old) =>
        old && old.id === orderId
          ? {
              ...old,
              amountLeftToPay: paymentResponse.amountLeftToPay,
              amountPaid: paymentResponse.amountPaid,
              payments: paymentResponse.payments,
            }
          : old
      );
    },
    []
  );

  const fetchSelectedOrderPayments = useCallback(async (orderId: number) => {
    const paymentsVersion = paymentsVersionRef.current;
    const payments = await orderService.getPayments(orderId);
    if (
      selectedOrderIdRef.current !== orderId ||
      paymentsVersion !== paymentsVersionRef.current
    ) {
      return;
    }
    setSelectedOrder((old) =>
      old?.id === orderId ? { ...old, payments } : old
    );
  }, []);

  const removeOrderInOverviewList = useCallback(
    (orderToRemove: Order) => {
      setOrders((old) => old.filter((order) => order.id !== orderToRemove.id));
      setTotalElements((old) => old - 1);
      refreshDeadlineCounts();
    },
    [refreshDeadlineCounts]
  );

  const loadOrders = useCallback(async () => {
    ordersRequestRef.current += 1;
    const request = ordersRequestRef.current;
    const isSuperseded = () => request !== ordersRequestRef.current;
    setIsListLoading(true);
    try {
      const isPageUnchanged = lastPageValueRef.current === page;

      const statuses = Object.keys(params).filter((key) =>
        orderStatusArray.includes(key)
      );

      const priorities = Object.keys(params).filter((key) =>
        orderPriorityArray.includes(key)
      );

      const response = await orderService.fetchPaginated({
        statuses,
        priorities,
        searchTerm: params[Q_PARAM.SEARCH_TERM],
        sortCriteria: params[Q_PARAM.SORT_CRITERIA] as SortCriteriaType,
        sort: params[Q_PARAM.SORT] as SortType,
        executionStatuses: getExecutionStatuses(params),
        ...(isDeadlineView && { deadlineOnly: true }),
        page: isPageUnchanged ? 0 : page,
        perPage,
      });
      if (isSuperseded()) return null;
      setPage(response.page);
      setTotal(response.total);
      setTotalElements(response.totalElements);
      setOrders(response.data);
      lastPageValueRef.current = response.page;
      return response.totalElements;
    } catch (error) {
      console.error(error);
      return null;
    } finally {
      if (!isSuperseded()) {
        setIsListLoading(false);
        refreshDeadlineCounts();
      }
    }
  }, [isDeadlineView, page, params, perPage, refreshDeadlineCounts]);

  const fetchOrders = useCallback(async () => {
    await loadOrders();
  }, [loadOrders]);

  const setPerPage = useCallback((value: number) => {
    if (!ORDERS_PER_PAGE_OPTIONS.includes(value)) return;
    localStorageService.ordersPerPage = String(value);
    setPerPageState(value);
  }, []);

  const refreshOrdersAfterStatusChange = useCallback(async () => {
    const fetchedTotal = await loadOrders();
    if (
      !isDeadlineView &&
      fetchedTotal === 0 &&
      params[Q_PARAM.EXECUTION_STATUS] === 'ARCHIVED'
    ) {
      setQParam(Q_PARAM.EXECUTION_STATUS, 'ACTIVE');
    }
  }, [isDeadlineView, loadOrders, params, setQParam]);

  const fetchSelectedOrder = useCallback(
    async (orderId: number) => {
      const orderVersion = orderVersionRef.current;
      const paymentsVersion = paymentsVersionRef.current;
      try {
        setIsSelectedOrderLoading(true);
        const response = await orderService.getOrder(orderId);
        const isStale =
          selectedOrderIdRef.current !== orderId ||
          orderVersion !== orderVersionRef.current ||
          paymentsVersion !== paymentsVersionRef.current;
        if (!isStale) mergeOrderIntoState(response, true);
      } catch (error) {
        console.error(error);
        if (selectedOrderIdRef.current === orderId) {
          setSelectedOrderError({
            orderId,
            status: axios.isAxiosError(error)
              ? error.response?.status
              : undefined,
          });
          setSelectedOrder((old) => (old?.id === orderId ? null : old));
        }
      } finally {
        if (selectedOrderIdRef.current === orderId)
          setIsSelectedOrderLoading(false);
      }
    },
    [mergeOrderIntoState]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, page, perPage]);

  useEffect(() => {
    selectedOrderIdRef.current = selectedOrderId;
    setSelectedOrderError(null);
    if (selectedOrderId > 0) {
      fetchSelectedOrder(selectedOrderId);
    } else {
      setSelectedOrder(null);
      setIsSelectedOrderLoading(false);
    }
  }, [fetchSelectedOrder, selectedOrderId]);

  const value = useMemo(
    () => ({
      orders,
      page,
      perPage,
      total,
      totalElements,
      deadlineCounts,
      isLoading,
      selectedOrder,
      selectedOrderError,
      linkedHistoryId,
      applyOrderResponse,
      removeOrderInOverviewList,
      fetchOrders,
      refreshOrdersAfterStatusChange,
      fetchSelectedOrderPayments,
      setSelectedOrder,
      setLinkedHistoryId,
      setPage,
      setPerPage,
      setSelectedOrderId,
      updatePaymentInOverview,
    }),
    [
      orders,
      page,
      perPage,
      total,
      totalElements,
      deadlineCounts,
      isLoading,
      selectedOrder,
      selectedOrderError,
      linkedHistoryId,
      applyOrderResponse,
      removeOrderInOverviewList,
      fetchOrders,
      refreshOrdersAfterStatusChange,
      fetchSelectedOrderPayments,
      setPerPage,
      updatePaymentInOverview,
    ]
  );

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
};

export default OrdersProvider;
