import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { orderService } from '../../api';
import OrdersProvider from '../../store/OrdersProvider/Orders.provider';
import { buildOrder, buildPage } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import {
    MEDIA,
    declarationsFor,
    declarationsOfElement,
} from '../../test/styleRules';
import { OrderOverview } from '../../types/Order';
import { DASHBOARD_COLUMN_GAP, ORDERS_LIST_WIDTH } from '../../util/layout';
import DashboardPage from './Dashboard.page';

// jsdom has no ResizeObserver; order cards observe their own size.
class NoopResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const renderDashboardPage = () => {
    vi.stubGlobal('ResizeObserver', NoopResizeObserver);
    vi.spyOn(orderService, 'fetchPaginated').mockResolvedValue(
        buildPage({ data: [buildOrder() as unknown as OrderOverview] })
    );
    return renderWithProviders(
        <OrdersProvider>
            <DashboardPage />
        </OrdersProvider>,
        { url: '/dashboard' }
    );
};

describe('Dashboard max content width: dashboard body', () => {
    it('The list column is as wide as an order card and the gap is 64px', () => {
        expect(ORDERS_LIST_WIDTH).toBe(380);
        expect(DASHBOARD_COLUMN_GAP).toBe(64);
    });

    it('Details column stays reserved with no selected order', async () => {
        const { container } = renderDashboardPage();
        const card = (await screen.findByText('Jerseys')).closest(
            '.order-card'
        )!;

        const body = container.querySelector('.dashboard-page__body')!;
        expect(body.querySelector('.details')).toBeNull();

        const desktopBody = declarationsFor(
            '.dashboard-page__body',
            MEDIA.desktop
        );
        expect(desktopBody.display).toBe('grid');
        expect(desktopBody['grid-template-columns']).toBe(
            `${ORDERS_LIST_WIDTH}px minmax(0,1fr)`
        );
        expect(desktopBody['column-gap']).toBe(`${DASHBOARD_COLUMN_GAP}px`);
        // Columns keep their own height instead of stretching to the row.
        expect(desktopBody['align-items']).toBe('start');
        // The list keeps its own area; details go in the reserved column.
        expect(desktopBody['grid-template-areas']).toBe("'orders details'");
        expect(declarationsFor('.details', MEDIA.desktop)['grid-area']).toBe(
            'details'
        );
        expect(declarationsOfElement(card).width).toBe(
            `${ORDERS_LIST_WIDTH}px`
        );
    });

    it('Narrow desktop shrinks the search instead of scrolling', async () => {
        renderDashboardPage();
        await screen.findByText('Jerseys');

        const search = declarationsFor('.search', MEDIA.desktop);
        expect(search.width).toBe('100%');
        expect(search['max-width']).toBe('400px');
    });

    it('Tablet and mobile dashboard body layouts are unchanged', async () => {
        renderDashboardPage();
        await screen.findByText('Jerseys');

        expect(declarationsFor('.dashboard-page__body')).toMatchObject({
            display: 'flex',
            'justify-content': 'space-between',
            gap: '64px',
        });
        expect(
            declarationsFor('.dashboard-page__body', MEDIA.tablet)
        ).toMatchObject({ 'flex-direction': 'column', gap: '64px' });
        expect(declarationsFor('.details', MEDIA.tablet)).toEqual({
            position: 'absolute',
            left: '0',
            top: '80px',
        });
        expect(declarationsFor('.search', MEDIA.tablet)).toEqual({
            width: '100%',
        });
    });
});
