import { screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { orderService, publicTenantService } from '../../api';
import { buildOrder } from '../../test/orderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { OrderTracking } from '../../types/Order';
import IdTrackingPage from './IdTracking.page';

describe('Active orders management: missing expected completion date', () => {
    it('A missing expected completion date shows "Not set" (public tracking page)', async () => {
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Shop',
            slug: 'shop',
            logoUrl: null,
            socialLink: null,
            features: ['orders'],
            accentColor: null,
            backgroundColor: null,
            textColor: null,
            mutedTextColor: null,
            subtleTextColor: null,
        });
        const { id, trackingId, name, description, status } = buildOrder();
        const tracked: OrderTracking = {
            id,
            trackingId,
            name,
            description,
            status,
            statusHistory: [],
            postalService: '',
            postalCode: '',
            plannedEndingDate: null,
            lastUpdatedDate: '2026-12-01',
            legalEntity: false,
            amountLeftToPay: 200,
        };
        vi.spyOn(orderService, 'trackOrder').mockResolvedValue(tracked);

        renderWithProviders(
            <Routes>
                <Route
                    path="/track/:tenantSlug/:trackingId"
                    element={<IdTrackingPage />}
                />
            </Routes>,
            { url: '/track/shop/TRACK-42' }
        );

        expect(await screen.findByText('Not set')).toBeInTheDocument();
    });
});

describe('Show actual completion date on the tracking page', () => {
    const EXPECTED_DUE =
        '.id-tracking-details__order-info__container--expected-due';

    beforeEach(() => {
        vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
            name: 'Shop',
            slug: 'shop',
            logoUrl: null,
            socialLink: null,
            features: ['orders'],
            accentColor: null,
            backgroundColor: null,
            textColor: null,
            mutedTextColor: null,
            subtleTextColor: null,
        });
    });

    const renderTracking = async (overrides: Partial<OrderTracking>) => {
        const { id, trackingId, name, description } = buildOrder();
        vi.spyOn(orderService, 'trackOrder').mockResolvedValue({
            id,
            trackingId,
            name,
            description,
            status: 'SEWING',
            statusHistory: [],
            postalService: '',
            postalCode: '',
            plannedEndingDate: '2026-12-15',
            lastUpdatedDate: '2026-12-01',
            legalEntity: false,
            amountLeftToPay: 200,
            ...overrides,
        });
        const { container } = renderWithProviders(
            <Routes>
                <Route
                    path="/track/:tenantSlug/:trackingId"
                    element={<IdTrackingPage />}
                />
            </Routes>,
            { url: '/track/shop/TRACK-42' }
        );
        await screen.findByText(name);
        return container.querySelector<HTMLElement>(EXPECTED_DUE);
    };

    it('DONE order shows the date it was moved to done', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: '2026-11-20T14:30:00',
        });
        expect(row).not.toBeNull();
        const r = within(row!);
        expect(r.getByText(/Done date:/)).toBeInTheDocument();
        expect(r.getByText('20.11.2026')).toBeInTheDocument();
        expect(r.queryByText('15.12.2026')).not.toBeInTheDocument();
        expect(r.queryByText(/Expected Completion/)).not.toBeInTheDocument();
    });

    it('Non-DONE order shows the planned date as before', async () => {
        const row = await renderTracking({ status: 'SEWING' });
        const r = within(row!);
        expect(r.getByText(/Expected Completion/)).toBeInTheDocument();
        expect(r.getByText('15.12.2026')).toBeInTheDocument();
    });

    it('Row keeps its wrapper and className', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: '2026-11-20T14:30:00',
        });
        expect(row).toHaveTextContent('20.11.2026');
        expect(row?.tagName).toBe('DIV');
    });

    it('Row hidden for pending extensions', async () => {
        const row = await renderTracking({
            status: 'PENDING',
            extension: true,
        });
        expect(row).toBeNull();
    });

    it('DONE order with null completion date shows "Not set"', async () => {
        const row = await renderTracking({
            status: 'DONE',
            dateWhenMovedToDone: null,
        });
        expect(within(row!).getByText('Not set')).toBeInTheDocument();
        expect(within(row!).queryByText('15.12.2026')).not.toBeInTheDocument();
    });

    it('DONE order with missing completion date shows "Not set"', async () => {
        const row = await renderTracking({ status: 'DONE' });
        expect(within(row!).getByText('Not set')).toBeInTheDocument();
    });

    it('Non-DONE order with a stray completion date shows the planned date', async () => {
        const row = await renderTracking({
            status: 'PRINTING',
            dateWhenMovedToDone: '2026-11-20',
        });
        const r = within(row!);
        expect(r.getByText('15.12.2026')).toBeInTheDocument();
        expect(r.queryByText('20.11.2026')).not.toBeInTheDocument();
    });

    it.each([
        { legalEntity: false, shown: '5001' },
        { legalEntity: true, shown: '6001' },
    ])(
        'Amount left to pay is $shown when legal entity is $legalEntity',
        async ({ legalEntity, shown }) => {
            await renderTracking({
                legalEntity,
                amountLeftToPay: 5001,
                amountLeftToPayWithTax: 6001,
            });
            expect(
                screen.getByText('Amount Left to Pay:').parentElement
            ).toHaveTextContent(`Amount Left to Pay:${shown}`);
        }
    );
});
