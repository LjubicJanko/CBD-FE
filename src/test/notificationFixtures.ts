import { AppNotification } from '../types/Notification';

export const buildNotification = (
    overrides: Partial<AppNotification> = {}
): AppNotification => ({
    id: 1,
    type: 'STATUS_CHANGED',
    orderId: 5,
    orderName: 'Jerseys',
    historyId: 42,
    actorType: 'STAFF',
    actorName: 'marko',
    customerName: null,
    customerPhone: null,
    fromStatus: 'DESIGN',
    toStatus: 'PRINT_READY',
    fromExecutionStatus: null,
    executionStatus: null,
    dueDate: null,
    read: false,
    createdAt: '2026-12-08T09:30:00',
    ...overrides,
});

export const buildNotificationPage = (
    data: AppNotification[],
    overrides: { total?: number; totalElements?: number } = {}
) => ({
    page: 0,
    perPage: 20,
    total: overrides.total ?? 1,
    totalElements: overrides.totalElements ?? data.length,
    data,
});
