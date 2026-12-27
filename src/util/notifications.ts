import { AppNotification } from '../types/Notification';

export const getNotificationMessageKey = (n: AppNotification): string => {
    switch (n.type) {
        case 'EXTENSION_REQUESTED':
            return 'extension-requested';
        case 'CUSTOMER_ORDER_REQUESTED':
            return 'customer-order-requested';
        case 'EXTENSIONS_COMBINED':
            return 'extensions-combined';
        case 'STATUS_CHANGED':
            return 'status-changed';
        case 'ORDER_AT_RISK':
            return 'deadline-at-risk';
        case 'ORDER_LATE':
            return 'deadline-late';
        case 'EXECUTION_STATUS_CHANGED':
            if (n.executionStatus === 'PAUSED') return 'paused';
            if (n.executionStatus === 'CANCELED') return 'canceled';
            if (n.executionStatus === 'ARCHIVED') return 'archived';
            return n.fromExecutionStatus === 'PAUSED' ? 'resumed' : 'restored';
    }
};

export const getNotificationLink = (n: AppNotification): string => {
    const params = new URLSearchParams({ orderId: String(n.orderId) });
    if (n.historyId !== null) params.set('historyId', String(n.historyId));
    return `/dashboard?${params.toString()}`;
};
