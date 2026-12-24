import { createContext, Dispatch, SetStateAction } from 'react';
import {
  DeadlineCounts,
  Order,
  OrderMutationResponse,
  OrderOverview,
} from '../../types/Order';
import { UpdatePaymentsResponse } from '../../types/Payment';
import { DEFAULT_ORDERS_PER_PAGE } from '../../util/constants';

export type SelectedOrderError = {
  orderId: number;
  status: number | undefined;
};

interface OrdersContext {
  orders: OrderOverview[];
  page: number;
  perPage: number;
  total: number;
  totalElements: number;
  deadlineCounts: DeadlineCounts;
  isLoading: boolean;
  selectedOrder: Order | null;
  selectedOrderError: SelectedOrderError | null;
  linkedHistoryId: number | null;
  setLinkedHistoryId: Dispatch<SetStateAction<number | null>>;
  applyOrderResponse: (response: OrderMutationResponse) => void;
  removeOrderInOverviewList: (orderToUpdate: Order) => void;
  fetchOrders: () => Promise<void>;
  refreshOrdersAfterStatusChange: () => Promise<void>;
  fetchSelectedOrderPayments: (orderId: number) => Promise<void>;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  setPerPage: (perPage: number) => void;
  setSelectedOrder: Dispatch<SetStateAction<Order | null>>;
  setSelectedOrderId: React.Dispatch<React.SetStateAction<number>>;
  updatePaymentInOverview: (
    orderId: number,
    payment: UpdatePaymentsResponse
  ) => void;
}

export default createContext<OrdersContext>({
  orders: [],
  page: 0,
  perPage: DEFAULT_ORDERS_PER_PAGE,
  total: 0,
  totalElements: 0,
  deadlineCounts: { late: 0, atRisk: 0 },
  isLoading: false,
  selectedOrder: null,
  selectedOrderError: null,
  linkedHistoryId: null,
  setLinkedHistoryId: () => {},
  applyOrderResponse: () => {},
  removeOrderInOverviewList: () => {},
  fetchOrders: () => new Promise(() => {}),
  refreshOrdersAfterStatusChange: () => new Promise(() => {}),
  fetchSelectedOrderPayments: () => new Promise(() => {}),
  setPage: () => {},
  setPerPage: () => {},
  setSelectedOrder: () => {},
  setSelectedOrderId: () => {},
  updatePaymentInOverview: () => {},
});
