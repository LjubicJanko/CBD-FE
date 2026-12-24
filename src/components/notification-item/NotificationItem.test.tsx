import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildNotification } from '../../test/notificationFixtures';
import { AppNotification } from '../../types/Notification';
import NotificationItem from './NotificationItem.component';

const setWidth = (width: number) =>
    Object.defineProperty(window, 'innerWidth', {
        value: width,
        configurable: true,
    });

const renderItem = (overrides: Partial<AppNotification>) => {
    const handlers = {
        onOpen: vi.fn(),
        onToggleRead: vi.fn(),
        onDelete: vi.fn(),
    };
    render(
        <ul>
            <NotificationItem
                notification={buildNotification({
                    type: 'EXTENSION_REQUESTED',
                    actorType: 'CUSTOMER',
                    actorName: null,
                    fromStatus: null,
                    toStatus: null,
                    ...overrides,
                })}
                {...handlers}
            />
        </ul>
    );
    return handlers;
};

const PHONE = '+381 64 123-4567';

afterEach(() => setWidth(1024));

describe('Late order warnings: notification items', () => {
    it.each([
        ['ORDER_AT_RISK', 'Order Jerseys is due soon (27.12.2026)'],
        ['ORDER_LATE', 'Order Jerseys is late (expected 27.12.2026)'],
    ] as const)('%s shows the due date', (type, message) => {
        renderItem({
            type,
            actorType: 'SYSTEM',
            historyId: null,
            dueDate: '2026-12-27',
        });
        expect(screen.getByText(message)).toBeInTheDocument();
    });
});

describe('Customer contact on extension-request notifications', () => {
    it('Customer name replaces "Customer"', () => {
        renderItem({ customerName: 'Jane Doe' });
        expect(screen.getByText(/Jane Doe/)).toBeInTheDocument();
        expect(screen.queryByText(/Customer/)).not.toBeInTheDocument();
    });

    it('Fallback to Customer', () => {
        renderItem({ customerName: null });
        expect(screen.getByText(/Customer/)).toBeInTheDocument();
    });

    it('Empty customer name falls back to Customer', () => {
        renderItem({ customerName: '' });
        expect(screen.getByText(/Customer/)).toBeInTheDocument();
    });

    it('Phone is a tap-to-call link on mobile', async () => {
        setWidth(400);
        const handlers = renderItem({ customerPhone: PHONE });
        const link = screen.getByRole('link', { name: PHONE });
        expect(link).toHaveAttribute('href', 'tel:+381641234567');
        expect(link.closest('button')).toBeNull();

        await userEvent.click(link);
        expect(handlers.onOpen).not.toHaveBeenCalled();
        expect(handlers.onToggleRead).not.toHaveBeenCalled();
    });

    it('Only a leading plus is kept in the tel link', () => {
        setWidth(400);
        renderItem({ customerPhone: '064+123' });
        expect(screen.getByRole('link')).toHaveAttribute('href', 'tel:064123');
    });

    it('Phone is plain text on desktop', () => {
        setWidth(1280);
        renderItem({ customerPhone: PHONE });
        expect(screen.getByText(PHONE)).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('Phone is trimmed before display and dialing', () => {
        setWidth(400);
        renderItem({ customerPhone: `  ${PHONE}  ` });
        const link = screen.getByRole('link', { name: PHONE });
        expect(link).toHaveAttribute('href', 'tel:+381641234567');
    });

    it('Whitespace-only phone renders no phone line', () => {
        setWidth(400);
        renderItem({ customerPhone: '   ' });
        expect(document.querySelector('.notification-item__phone')).toBeNull();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('Phone without digits is plain text on mobile', () => {
        setWidth(400);
        renderItem({ customerPhone: 'n/a' });
        expect(screen.getByText('n/a')).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('No phone line without a phone', () => {
        renderItem({ customerPhone: null });
        expect(document.querySelector('.notification-item__phone')).toBeNull();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
});
