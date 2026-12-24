import { GetAllPaginatedResponse, Order } from '../types/Order';

export const buildOrder = (overrides: Partial<Order> = {}): Order => ({
    id: 42,
    trackingId: 'TRACK-42',
    name: 'Jerseys',
    description: 'Team jerseys',
    note: '',
    status: 'SEWING',
    priority: 'MEDIUM',
    executionStatus: 'ACTIVE',
    statusHistory: [],
    acquisitionCost: 100,
    salePrice: 200,
    legalEntity: false,
    postalService: '',
    postalCode: '',
    plannedEndingDate: '2026-12-10',
    deadlineStatus: null,
    amountPaid: 0,
    amountLeftToPay: 200,
    payments: [],
    pausingComment: '',
    ...overrides,
});

export const buildPage = (
    overrides: Partial<GetAllPaginatedResponse> = {}
): GetAllPaginatedResponse => ({
    page: 0,
    perPage: 5,
    total: 1,
    totalElements: 1,
    data: [],
    ...overrides,
});
