import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { publicTenantService } from '../../api';
import { buildTenant } from '../../test/customOrderFixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import HeaderComponent from '../../components/header/Header.component';
import HomeComponent from './Home.page';

const open = async (features: string[]) => {
    vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue(
        buildTenant(features)
    );
    renderWithProviders(
        <Routes>
            <Route path="/:tenantSlug" element={<HomeComponent />} />
        </Routes>,
        { url: '/acme' }
    );
    await screen.findByText('ID tracking').catch(() => {});
};

describe('Customer reaches the order page', () => {
    it('follows the custom order card to the wizard address', async () => {
        await open(['custom-order']);
        expect(
            (await screen.findByText('Design your jersey')).closest('a')
        ).toHaveAttribute('href', '/custom-order/acme');
    });

    it('offers order tracking to a tenant with only custom orders public', async () => {
        await open(['custom-order']);
        expect(
            (await screen.findByText('ID tracking')).closest('a')
        ).toHaveAttribute('href', '/track/acme');
    });

    it('shows no card without the feature', async () => {
        await open(['banners']);
        expect(screen.queryByText('Design your jersey')).toBeNull();
    });

    it('has its header title and no share button', () => {
        window.innerWidth = 390;
        renderWithProviders(<HeaderComponent />, {
            token: '',
            url: '/custom-order/acme',
        });
        expect(screen.getByRole('heading')).toHaveTextContent('Order jerseys');
        expect(screen.queryByTestId('ShareIcon')).toBeNull();
    });
});
