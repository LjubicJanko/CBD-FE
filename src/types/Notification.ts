export type NotificationType =
    | 'EXTENSION_REQUESTED'
    | 'STATUS_CHANGED'
    | 'EXECUTION_STATUS_CHANGED'
    | 'EXTENSIONS_COMBINED';

export type NotificationActorType = 'STAFF' | 'CUSTOMER';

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
    read: boolean;
    /** Server local time, no zone: YYYY-MM-DDTHH:mm:ss. */
    createdAt: string;
};

export type NotificationPreference = {
    type: NotificationType;
    enabled: boolean;
};
