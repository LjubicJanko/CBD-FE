import { AxiosError } from 'axios';
import { StatusData } from '../../components/modals/status-change/StatusChangeModal.component';
import {
  ContactInfoData,
  CreateOrder,
  GetAllPaginatedResponse,
  OrderExecutionStatus,
  OrderStatus,
  OrderTracking,
  OrderUpdatePayload,
} from '../../types/Order';
import { NewPayment, Payment } from '../../types/Payment';
import { ApiError } from '../../types/Response';
import { CustomOrderEdit, FileKind } from '../../types/CustomOrder';
import client from '../client';
import privateClient from '../privateClient';
import {
  SortCriteriaType,
  SortType,
} from '../../components/modals/filters/FiltersModal.component';
import { CombineExtensionsReqDto, OrderExtensionReqDto } from '../../types/OrderExtension';

export type FetchPaginatedProps = {
  searchTerm?: string;
  statuses?: string[];
  priorities?: string[];
  executionStatuses?: string[];
  sortCriteria?: SortCriteriaType;
  sort?: SortType;
  page?: number;
  perPage?: number;
};

export type SearchProps = {
  searchTerm?: string;
  page?: number;
  perPage?: number;
};

const trackOrder = async (tenantSlug: string, trackingId: string) => {
  try {
    const data = await client
      .get(`/orders/track/${tenantSlug}/${trackingId}`)
      .then((res) => res.data);
    return data;
  } catch (error) {
    const axiosError = error as AxiosError<ApiError>;
    if (axiosError.response) {
      const status = axiosError.response.status;

      if (status === 404) {
        throw new Error('order-not-found');
      } else {
        throw new Error(
          `An error occurred while tracking the order: ${
            axiosError.response.data?.description || 'Unknown error.'
          }`
        );
      }
    }

    throw new Error('A network error occurred. Please try again later.');
  }
};

const getOrder = async (id: number) =>
  privateClient.get('/orders/get/' + id).then((res) => res.data);

const getAll = async (statuses?: string[]) =>
  privateClient
    .get('/orders/get', {
      params: { statuses },
      paramsSerializer: (params) => {
        const searchParams = new URLSearchParams();
        if (params.statuses) {
          params.statuses.forEach((status: string) =>
            searchParams.append('statuses', status)
          );
        }
        return searchParams.toString();
      },
    })
    .then((res) => res.data);

const fetchPaginated = async (props: FetchPaginatedProps) =>
  privateClient
    .get('/orders/fetchPageable', {
      params: {
        searchTerm: props.searchTerm,
        statuses: props.statuses,
        priorities: props.priorities,
        executionStatuses: props.executionStatuses,
        sortCriteria: props.sortCriteria,
        sort: props.sort,
        page: props.page ?? 0,
        perPage: props.perPage ?? 5,
      },
      paramsSerializer: (params) => {
        const searchParams = new URLSearchParams();

        if (params.statuses) {
          params.statuses.forEach((status: string) =>
            searchParams.append('statuses', status)
          );
        }

        if (params.priorities) {
          params.priorities.forEach((priority: string) =>
            searchParams.append('priorities', priority)
          );
        }

        if (params.executionStatuses) {
          params.executionStatuses.forEach((executionStatus: string) =>
            searchParams.append('executionStatuses', executionStatus)
          );
        }

        searchParams.append(
          'sortCriteria',
          (props.sortCriteria ?? 'expected-date').toString()
        );
        searchParams.append('searchTerm', (props.searchTerm ?? '').toString());
        searchParams.append('sort', (props.sort ?? 'desc').toString());
        searchParams.append('page', (props.page ?? 0).toString());
        searchParams.append('perPage', (props.perPage ?? 5).toString());

        return searchParams.toString();
      },
    })
    .then((res) => res.data as GetAllPaginatedResponse);

const changeStatus = async (
  id?: number,
  statusData?: StatusData & { expectedStatus: OrderStatus }
) => {
  const {
    closingComment = '',
    postalCode = '',
    postalService = '',
    printFilesUrl,
    expectedStatus,
  } = statusData ?? {};

  return privateClient
    .post(`/orders/changeStatus/${id}`, {
      closingComment,
      postalCode,
      postalService,
      printFilesUrl: printFilesUrl ?? null,
      expectedStatus,
    })
    .then((res) => res.data);
};

const editPrintFilesUrl = async (id: number, printFilesUrl: string | null) =>
  privateClient
    .put(`/orders/editPrintFilesUrl/${id}`, { printFilesUrl })
    .then((res) => res.data);

const searchOrders = async (props: SearchProps) =>
  privateClient
    .get('/orders/search', {
      params: {
        searchTerm: props?.searchTerm,
        page: props.page ?? 0,
        perPage: props.perPage ?? 5,
      },
    })
    .then((res) => res.data);

const createOrder = async (data: CreateOrder) =>
  privateClient.post('/orders/create', data).then((res) => res.data);

const updateOrder = async (order: OrderUpdatePayload) =>
  privateClient.put(`/orders/${order.id}`, order).then((res) => res.data);

const changeExecutionStatus = async (
  id: number,
  executionStatus: OrderExecutionStatus,
  note: string,
  plannedEndingDate?: string
) => {
  return privateClient
    .put(`/orders/changeExecutionStatus/${id}`, {
      executionStatus,
      note,
      ...(plannedEndingDate && { plannedEndingDate }),
    })
    .then((res) => res.data);
};

const deleteOrder = async (id: number) => {
  return privateClient.delete(`/orders/delete/${id}`);
};

const pauseOrder = async (id: number, pauseComment: string) =>
  privateClient
    .put(`/orders/pause/${id}`, { pausingComment: pauseComment })
    .then((res) => res.data);

const reactivateOrder = async (id: number) =>
  privateClient.put(`/orders/reactivate/${id}`).then((res) => res.data);

const getPayments = async (orderId: number) =>
  privateClient
    .get(`/orders/payments/${orderId}`)
    .then((res) => res.data as Payment[]);

const addPayment = async (payment: NewPayment, orderId: number) =>
  privateClient
    .post(`/orders/addPayment/${orderId}`, payment)
    .then((res) => res.data);

const editPayment = async (payment: Payment, orderId: number) =>
  privateClient
    .put(`/orders/editPayment/${orderId}`, payment)
    .then((res) => res.data);

const deletePayment = async (id: number, paymentId: number) =>
  privateClient
    .put(`/orders/deletePayment/${id}?paymentId=${paymentId}`)
    .then((res) => res.data);

const createOrderExtension = async (tenantSlug: string, data: OrderExtensionReqDto) =>
  client.post(`/orderExtend/${tenantSlug}/create`, data).then((res) => res.data);

const createCustomOrder = async (tenantSlug: string, form: FormData) =>
  client
    .post(`/public/custom-orders/${tenantSlug}`, form)
    .then((res) => res.data as { trackingId: string });

const editCustomOrder = async (
  tenantSlug: string,
  trackingId: string,
  data: CustomOrderEdit
) =>
  client
    .put(`/public/custom-orders/${tenantSlug}/${trackingId}`, data)
    .then((res) => res.data as OrderTracking);

const downloadOrderFile = async (id: number, kind: FileKind) =>
  privateClient
    .get(`/orders/${id}/files/${kind}`, { responseType: 'blob' })
    .then((res) => res.data as Blob);

const editContactInfo = async (id: number, data: ContactInfoData) =>
  privateClient
    .put(`/orders/editContactInfo/${id}`, data)
    .then((res) => res.data);

const editExtension = async (tenantSlug: string, trackingId: string, data: OrderExtensionReqDto) =>
  client.put(`/orderExtend/${tenantSlug}/edit/${trackingId}`, data).then((res) => res.data);

const editShipmentInfo = async (id: number, postalService: string, postalCode: string) =>
  privateClient
    .put(`/orders/editShipmentInfo/${id}`, { postalService, postalCode })
    .then((res) => res.data);

const combineExtensions = async (data: CombineExtensionsReqDto) =>
  privateClient
    .post('/orders/combineExtensions', data)
    .then((res) => res.data);

export default {
  getOrder,
  trackOrder,
  getAll,
  changeStatus,
  searchOrders,
  createOrder,
  updateOrder,
  changeExecutionStatus,
  deleteOrder,
  pauseOrder,
  reactivateOrder,
  getPayments,
  addPayment,
  editPayment,
  deletePayment,
  fetchPaginated,
  createOrderExtension,
  createCustomOrder,
  editCustomOrder,
  downloadOrderFile,
  editContactInfo,
  editExtension,
  editShipmentInfo,
  combineExtensions,
  editPrintFilesUrl,
};
