import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOrder } from '../../test/orderFixtures';
import { declarationsOfElement } from '../../test/styleRules';
import { Order } from '../../types/Order';
import theme from '../../styles/theme';
import OrderCardComponent from './OrderCard.component';

class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const LATE = 'Past the expected completion date';
const AT_RISK = 'Expected completion date is close';

const renderCard = (overrides: Partial<Order>) =>
    render(<OrderCardComponent order={buildOrder(overrides)} />);

describe('Late order warnings: order card marker', () => {
    beforeEach(() => {
        vi.stubGlobal('ResizeObserver', NoopResizeObserver);
    });

    it.each([
        ['LATE', LATE, theme.ERROR, 'ReportProblemIcon'],
        ['AT_RISK', AT_RISK, theme.WARNING, 'AccessTimeFilledIcon'],
    ] as const)(
        '%s shows a marker with its own color, icon and tooltip',
        async (deadlineStatus, label, color, icon) => {
            renderCard({ deadlineStatus });

            const marker = screen.getByRole('img', { name: label });
            expect(
                document.querySelectorAll('.order-card__deadline')
            ).toHaveLength(1);
            expect(within(marker).getByTestId(icon)).toBeInTheDocument();
            const styles = declarationsOfElement(marker);
            expect(styles.color).toBe(color);
            expect(styles.color).not.toContain('var(');
            expect(styles['background-color']).not.toContain('var(');

            await userEvent.setup().hover(marker);
            expect(await screen.findByRole('tooltip')).toHaveTextContent(label);
        }
    );

    it('a past date without deadlineStatus shows no marker', () => {
        renderCard({ plannedEndingDate: '2020-01-01', deadlineStatus: null });
        expect(document.querySelector('.order-card__deadline')).toBeNull();
    });

    it('a future date with deadlineStatus LATE shows the marker', () => {
        renderCard({ plannedEndingDate: '2099-01-01', deadlineStatus: 'LATE' });
        expect(screen.getByRole('img', { name: LATE })).toBeInTheDocument();
    });
});
