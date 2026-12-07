import { Dayjs } from 'dayjs';
import { Payment } from './Payment';

export const OrderExecutionStatusEnum = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  CANCELED: 'CANCELED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type OrderExecutionStatus = keyof typeof OrderExecutionStatusEnum;

export type OrderExecutionStatusEnum =
  (typeof OrderExecutionStatusEnum)[keyof typeof OrderExecutionStatusEnum];

export enum OrderStatusEnum {
  PENDING = 'PENDING',
  DESIGN = 'DESIGN',
  PRINT_READY = 'PRINT_READY',
  PRINTING = 'PRINTING',
  SEWING = 'SEWING',
  SHIP_READY = 'SHIP_READY',
  SHIPPED = 'SHIPPED',
  DONE = 'DONE',
}

export type OrderStatus = keyof typeof OrderStatusEnum;

export enum OrderPriorityEnum {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export type OrderPriority = keyof typeof OrderPriorityEnum;

export const orderStatusArray = [
  'PENDING',
  'DESIGN',
  'PRINT_READY',
  'PRINTING',
  'SEWING',
  'SHIP_READY',
  'SHIPPED',
  'DONE',
];

export const orderPriorityArray = ['LOW', 'MEDIUM', 'HIGH'];

export type OrderHistoryEventType = 'COMBINED';

export type OrderStatusHistory = {
  id: number;
  /** Null on legacy rows and plain status/execution-status changes. */
  eventType?: OrderHistoryEventType | null;
  relatedOrderIds?: number[] | null;
  relatedOrderNames?: string[] | null;
  status: OrderStatus | null;
  executionStatus: OrderExecutionStatus | null;
  /** Read-only. Set only on execution-status rows; null/omitted otherwise. */
  previousExecutionStatus?: OrderExecutionStatus | null;
  closingComment: string | null;
  creationTime: string;
  user: string | null;
  postalCode?: string;
  postalService?: string;
  printFilesUrl?: string | null;
};

export type CreateOrder = {
  name: string;
  description: string;
  note: string;
  internalNote?: boolean;
  plannedEndingDate: string | number | Dayjs;
  legalEntity: boolean;
  acquisitionCost?: number;
  salePrice?: number;
  priority: OrderPriority;
};

export type ContactInfoData = {
  fullName: string;
  zipCode: string;
  city: string;
  address: string;
  phoneNumber: string;
};

export type OrderOverview = {
  id: number;
  name: string;
  description: string;
  status: OrderStatus;
  priority: OrderPriority;
  executionStatus: OrderExecutionStatus;
  /** Null while the order is paused (pausing clears it). */
  plannedEndingDate: string | null;
  dateWhenMovedToDone?: string;
  amountLeftToPay?: number;
  postalCode?: string;
  postalService?: string;
  extension?: boolean;
  printFilesUrl?: string | null;
};

export type Order = {
  id: number;
  trackingId: string;
  name: string;
  description: string;
  /**
   * Admin: string (null is normalized to ""). Non-admin: a string when the
   * note is visible, null/undefined when it is hidden (internal).
   */
  note?: string | null;
  /** Only meaningful for admins; null for everyone else. */
  internalNote?: boolean | null;
  status: OrderStatus;
  priority: OrderPriority;
  executionStatus: OrderExecutionStatus;
  statusHistory: OrderStatusHistory[];
  acquisitionCost: number;
  salePrice: number;
  salePriceWithTax?: number;
  legalEntity: boolean;
  postalService: string;
  postalCode: string;
  /** Null while the order is paused (pausing clears it). */
  plannedEndingDate: string | null;
  amountPaid: number;
  amountLeftToPay: number;
  payments?: Payment[] | null;
  pausingComment: string;
  priceDifference?: number;
  extension?: boolean;
  contactInfo?: ContactInfoData;
  printFilesUrl?: string | null;
};

// Order mutation endpoints return payments as null, and amountPaid as null
// for non-admin roles. Such fields must never overwrite known values.
export type OrderMutationResponse = Omit<Order, 'amountPaid' | 'payments'> & {
  amountPaid?: number | null;
  payments?: Payment[] | null;
};

export type OrderTracking = {
  id: number;
  trackingId: string;
  name: string;
  description: string;
  status: OrderStatus;
  statusHistory: OrderStatusHistory[];
  postalService: string;
  postalCode: string;
  /** Null while the order is paused (pausing clears it). */
  plannedEndingDate: string | null;
  lastUpdatedDate: string;
  /** Set only once the order is DONE. */
  dateWhenMovedToDone?: string | null;
  legalEntity: boolean;
  amountLeftToPay: number;
  amountLeftToPayWithTax?: number;
  extension?: boolean;
  contactInfo?: ContactInfoData;
};

export type GetAllPaginatedResponse = {
  page: number;
  perPage: number;
  total: number;
  totalElements: number;
  data: OrderOverview[];
};

export type PostServices = 'd' | 'city' | 'aks' | 'post' | 'bex';
