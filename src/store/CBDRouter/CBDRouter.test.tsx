import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CBDRouter from './CBDRouter';

vi.mock('../../pages', () => ({
    AttendanceScanPage: () => <p>scan page</p>,
    DashboardPage: () => null,
    HomePage: () => <p>home page</p>,
    IdTrackingPage: () => null,
    LoginPage: () => null,
    NotificationsPage: () => null,
    ProfilePage: () => null,
}));
vi.mock('../../components', () => ({ HeaderComponent: () => null }));
vi.mock('../../components/public-footer/PublicFooter.component', () => ({
    default: () => null,
}));
vi.mock('../BannerProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../AttendanceProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../NotificationsProvider', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('./PrivateRouteWrapper', () => ({
    default: () => <p>private area</p>,
}));

const open = (url: string) => {
    window.history.replaceState(null, '', url);
    render(<CBDRouter />);
};

describe('A logged-in visitor', () => {
    beforeEach(() => localStorage.setItem('token', 'token'));

    it('stays on the attendance scan route', async () => {
        open('/attendance/scan/acme/qr-token');

        expect(await screen.findByText('scan page')).toBeInTheDocument();
        expect(window.location.pathname).toBe(
            '/attendance/scan/acme/qr-token'
        );
    });

    it('is redirected to the dashboard from other public routes', async () => {
        open('/acme');

        expect(await screen.findByText('private area')).toBeInTheDocument();
        expect(window.location.pathname).toBe('/dashboard');
    });
});
