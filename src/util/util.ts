import { OrderStatus, PostServices } from '../types/Order';
import theme from '../styles/theme';

export const formatDuration = (seconds: number): string => {
  if (seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
};

export const statuses: OrderStatus[] = [
  'DESIGN',
  'PRINT_READY',
  'PRINTING',
  'SEWING',
  'SHIP_READY',
  'SHIPPED',
  'DONE',
];

export const extensionStatuses: OrderStatus[] = [
  'PENDING',
  'PRINT_READY',
  'PRINTING',
  'SEWING',
  'SHIP_READY',
  'SHIPPED',
  'DONE',
];

interface StatusChipProps {
  status:
    | 'DESIGN'
    | 'PENDING'
    | 'PRINT_READY'
    | 'PRINTING'
    | 'SEWING'
    | 'SHIP_READY'
    | 'SHIPPED'
    | 'DONE';
}

export const statusColors: Record<StatusChipProps['status'], string> = {
  DESIGN: '#4FC3F7',
  PENDING: '#4FC3F7',
  PRINT_READY: '#81C784',
  PRINTING: '#FFB74D',
  SEWING: '#26A69A',
  SHIP_READY: '#FF8A65',
  SHIPPED: '#AB47BC',
  DONE: '#388E3C',
};

const nextStatusDictionary = {
  DESIGN: 'PRINT_READY',
  PENDING: 'PRINT_READY',
  PRINT_READY: 'PRINTING',
  PRINTING: 'SEWING',
  SEWING: 'SHIP_READY',
  SHIP_READY: 'SHIPPED',
  SHIPPED: 'DONE',
  DONE: 'DONE',
};

export const customerOrderStatuses: OrderStatus[] = ['PENDING', ...statuses];

export const getNextStatus = (
  orderStatus: OrderStatus,
  isCustomerOrder = false
) => {
  if (isCustomerOrder && orderStatus === 'PENDING') return 'DESIGN';

  return nextStatusDictionary[orderStatus];
};

export enum privileges {
  ORDER_CREATE = 'order-create',
  ORDER_INFO_EDIT = 'order-info-edit',
  ORDER_CANCEL = 'order-cancel',
  ORDER_PAUSE = 'order-pause',
  MOVE_TO_PRINT_READY = 'move-to-print-ready',
  MOVE_TO_PRINTING = 'move-to-printing',
  MOVE_TO_SEWING = 'move-to-sewing',
  MOVE_TO_SHIP_READY = 'move-to-ship-ready',
  MOVE_TO_SHIPPED = 'move-to-shipped',
  MOVE_TO_DONE = 'move-to-done',
  PAYMENT_ADD = 'payment-add',
  ATTENDANCE_CHECK_IN = 'attendance-check-in',
  ATTENDANCE_VIEW_ALL = 'attendance-view-all',
  ATTENDANCE_EDIT = 'attendance-edit',
  LOCATION_MANAGE = 'location-manage',
}

export const textInputSX = {
  '& .MuiOutlinedInput-root': {
    '& fieldset': {
      borderColor: theme.SECONDARY_1,
    },
    '&:hover fieldset': {
      borderColor: theme.SECONDARY_1,
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.SECONDARY_1,
    },
  },
  '& .MuiInputLabel-root': {
    color: theme.SECONDARY_1,
  },
  '& .MuiInputLabel-root.Mui-focused': {
    color: theme.SECONDARY_1,
  },
};

export const trackingUrl: Record<PostServices, string> = {
  aks: 'https://www.aks.rs/pracenje-posiljke/',
  d: 'https://www.dexpress.rs/rs/pracenje-posiljaka',
  city: 'https://www.cityexpress.rs/pracenje-posiljke',
  post: 'https://www.posta.rs/cir/alati/pracenje-posiljke.aspx',
  bex: 'https://bexexpress.rs/pracenje-posiljke',
};

const PRINT_FILES_URL_MAX_LENGTH = 2048;
// eslint-disable-next-line no-control-regex
const WHITESPACE_OR_CONTROL = /[\s\u0000-\u001f\u007f]/;

export const isValidPrintFilesUrl = (value: string): boolean => {
  if (value.length > PRINT_FILES_URL_MAX_LENGTH) return false;
  if (WHITESPACE_OR_CONTROL.test(value)) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.username === '' &&
      url.password === '' &&
      url.hostname !== ''
    );
  } catch {
    return false;
  }
};

export const isSafeHttpsHref = (value?: string | null): value is string =>
  typeof value === 'string' && /^https:\/\//i.test(value);
