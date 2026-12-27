import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import { OrderOverview } from '../../types/Order';
import OrderCard from './OrderCard.component';

vi.stubGlobal(
    'ResizeObserver',
    class {
        observe() {}
        disconnect() {}
    }
);

const order = {
    id: 1,
    name: 'Falcons',
    description: 'Kit',
    status: 'PENDING',
    priority: 'MEDIUM',
    executionStatus: 'ACTIVE',
    plannedEndingDate: null,
    deadlineStatus: null,
} as OrderOverview;

describe('Card marker', () => {
    it('marks a customer order', () => {
        renderWithProviders(
            <OrderCard order={{ ...order, customerOrder: true }} />
        );
        expect(screen.getByLabelText('Customer order')).toBeInTheDocument();
    });

    it('does not mark other orders', () => {
        renderWithProviders(<OrderCard order={order} />);
        expect(screen.queryByLabelText('Customer order')).toBeNull();
    });
});
