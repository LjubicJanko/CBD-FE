import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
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
