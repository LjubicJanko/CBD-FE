import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { publicTenantService } from '../../api';
import { PublicTenant } from '../../api/services/publicTenant';
import AuthContext from '../../store/AuthProvider/Auth.context';
import { AuthData } from '../../types/Auth';
import {
    MEDIA,
    declarationsFor,
    declarationsOfElement,
} from '../../test/styleRules';
import { CONTENT_MAX_WIDTH } from '../../util/layout';
import HeaderComponent from './Header.component';

const renderHeader = ({ token, url }: { token: string; url: string }) => {
    window.history.replaceState(null, '', url);
    vi.spyOn(publicTenantService, 'getTenantBySlug').mockResolvedValue({
        name: 'Acme',
        features: ['order-extension'],
    } as unknown as PublicTenant);
    const authData = {
        privileges: [],
        roles: [],
        features: ['orders'],
        tenantSlug: 'acme',
    } as unknown as Omit<AuthData, 'token'>;
    return render(
        <AuthContext.Provider
            value={{
                token,
                authData: token ? authData : null,
                login: async () => true,
                logout: () => {},
            }}
        >
            <BrowserRouter>
                <HeaderComponent />
            </BrowserRouter>
        </AuthContext.Provider>
    );
};

const expectFullWidthBackground = (header: Element) => {
    const declarations = declarationsOfElement(header);
    expect(declarations.width).toBe('100%');
    expect(declarations['background-color']).toBeDefined();
    expect(declarations['box-shadow']).toBeDefined();
    expect(declarations).not.toHaveProperty('max-width');
    expect(declarations).not.toHaveProperty('margin-left');
    expect(declarations).not.toHaveProperty('margin-right');
};

const expectCappedAndCentered = (inner: Record<string, string>) => {
    expect(inner.width).toBe('100%');
    expect(inner['max-width']).toBe(`${CONTENT_MAX_WIDTH}px`);
    expect(inner.margin).toBe('0 auto');
    // The wrapper fills the bar's height and centers its content vertically.
    expect(inner.display).toBe('flex');
    expect(inner['align-items']).toBe('center');
    expect(inner.height).toBe('100%');
};

describe('Dashboard max content width: header', () => {
    it('Private header background is full width while its content is capped', () => {
        const { container } = renderHeader({
            token: 'token',
            url: '/dashboard',
        });

        const header = container.querySelector('header.header')!;
        const inner = header.querySelector(':scope > .header__inner')!;
        expect(inner).not.toBeNull();
        const [tenant, logo, right] = Array.from(inner.children);
        expect(tenant).toHaveClass('header__tenant');
        expect(tenant).toHaveTextContent('acme');
        expect(logo).toHaveClass('logo');
        expect(right).toHaveClass('header__right');
        expect(right.querySelector('#user-button')).not.toBeNull();

        expectFullWidthBackground(header);
        expect(declarationsOfElement(header)).not.toHaveProperty('padding');
        const innerDeclarations = declarationsFor('.header__inner');
        expectCappedAndCentered(innerDeclarations);
        // Tenant and menu are positioned against the capped wrapper.
        expect(innerDeclarations.position).toBe('relative');
        expect(innerDeclarations['justify-content']).toBe('center');
        expect(declarationsFor('.header__tenant').left).toBe('20px');
        expect(declarationsFor('.header__tenant', MEDIA.mobile).left).toBe(
            '16px'
        );
        expect(declarationsFor('.header__right').right).toBe('20px');
        expect(declarationsFor('.header__right', MEDIA.mobile).right).toBe(
            '16px'
        );
        expect(declarationsFor('.logo').left).toBe('50%');
    });

    it.each(['/', '/track', '/order-extension', '/login'])(
        'Public header background is full width while its content is capped (%s)',
        (page) => {
            const { container } = renderHeader({ token: '', url: page });

            const header = container.querySelector('header.public-header')!;
            const inner = header.querySelector(
                ':scope > .public-header__inner'
            )!;
            expect(inner).not.toBeNull();
            expect(inner.children).toHaveLength(1);
            expect(inner.firstElementChild!.className).toMatch(
                page === '/'
                    ? /public-header__home/
                    : /public-header__with-back-btn/
            );

            expectFullWidthBackground(header);
            expect(declarationsOfElement(header)).not.toHaveProperty('padding');
            const innerDeclarations = declarationsFor('.public-header__inner');
            expectCappedAndCentered(innerDeclarations);
            expect(innerDeclarations.padding).toBe('0 20px');
            expect(
                declarationsFor('.public-header__inner', MEDIA.mobile).padding
            ).toBe('0 16px');
        }
    );
});
