export type NotificationType =
    | 'EXTENSION_REQUESTED'
    | 'CUSTOMER_ORDER_REQUESTED'
    | 'STATUS_CHANGED'
    | 'EXECUTION_STATUS_CHANGED'
    | 'EXTENSIONS_COMBINED'
    | 'ORDER_AT_RISK'
    | 'ORDER_LATE';

export type NotificationActorType = 'STAFF' | 'CUSTOMER' | 'SYSTEM';

export type ServerLocalDateTime = string;

export type AppNotification = {
    id: number;
    type: NotificationType;
    orderId: number;
    orderName: string;
    historyId: number | null;
    actorType: NotificationActorType;
    actorName: string | null;
    customerName: string | null;
    customerPhone: string | null;
    fromStatus: string | null;
    toStatus: string | null;
    fromExecutionStatus: string | null;
    executionStatus: string | null;
    dueDate: string | null;
    read: boolean;
    createdAt: ServerLocalDateTime;
};

export type NotificationPreference = {
    type: NotificationType;
    enabled: boolean;
};
