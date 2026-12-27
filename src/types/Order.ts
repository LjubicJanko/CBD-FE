import { Dayjs } from 'dayjs';
import { CustomOrder } from './CustomOrder';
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
  eventType?: OrderHistoryEventType | null;
  relatedOrderIds?: number[] | null;
  relatedOrderNames?: string[] | null;
  status: OrderStatus | null;
  executionStatus: OrderExecutionStatus | null;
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

export type DeadlineStatus = 'LATE' | 'AT_RISK';

export type OrderOverview = {
  id: number;
  name: string;
  description: string;
  status: OrderStatus;
  priority: OrderPriority;
  executionStatus: OrderExecutionStatus;
  plannedEndingDate: string | null;
  deadlineStatus: DeadlineStatus | null;
  dateWhenMovedToDone?: string;
  amountLeftToPay?: number | null;
  postalCode?: string;
  postalService?: string;
  extension?: boolean;
  printFilesUrl?: string | null;
  customerOrder?: boolean;
};

export type Order = {
  id: number;
  trackingId: string;
  name: string;
  description: string;
  note?: string | null;
  internalNote?: boolean | null;
  status: OrderStatus;
  priority: OrderPriority;
  executionStatus: OrderExecutionStatus;
  statusHistory: OrderStatusHistory[];
  acquisitionCost: number;
  salePrice: number | null;
  salePriceWithTax?: number | null;
  legalEntity: boolean;
  postalService: string;
  postalCode: string;
  plannedEndingDate: string | null;
  deadlineStatus: DeadlineStatus | null;
  amountPaid: number;
  amountLeftToPay: number | null;
  payments?: Payment[] | null;
  pausingComment: string;
  priceDifference?: number | null;
  extension?: boolean;
  contactInfo?: ContactInfoData;
  printFilesUrl?: string | null;
  customerOrder?: boolean;
  customOrder?: CustomOrder | null;
};

export type OrderUpdatePayload = Omit<Order, 'salePrice'> & {
  salePrice?: number;
};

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
  postalService: string;
  postalCode: string;
  plannedEndingDate: string | null;
  lastUpdatedDate: string;
  dateWhenMovedToDone?: string | null;
  legalEntity: boolean;
  amountLeftToPay: number;
  amountLeftToPayWithTax?: number;
  extension?: boolean;
  editable?: boolean;
  contactInfo?: ContactInfoData;
  customerOrder?: boolean;
  customOrder?: CustomOrder | null;
  executionStatus?: OrderExecutionStatus | null;
};

export type GetAllPaginatedResponse = {
  page: number;
  perPage: number;
  total: number;
  totalElements: number;
  data: OrderOverview[];
};

export type PostServices = 'd' | 'city' | 'aks' | 'post' | 'bex';
