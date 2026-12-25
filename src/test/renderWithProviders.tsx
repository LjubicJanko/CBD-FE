import { render } from '@testing-library/react';
import { ReactElement } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import AuthContext from '../store/AuthProvider/Auth.context';
import SnackbarContext from '../store/SnackbarProvider/Snackbar.context';
import { AuthData } from '../types/Auth';

type Options = {
    privileges?: string[];
    roles?: string[];
    features?: string[];
    token?: string;
    superadmin?: boolean;
    url?: string;
};

export const renderWithProviders = (
    ui: ReactElement,
    {
        privileges = [],
        roles = [],
        features = ['orders'],
        token = 'token',
        superadmin = false,
        url = '/',
    }: Options = {}
) => {
    window.history.replaceState(null, '', url);
    const showSnackbar = vi.fn();
    const authData = {
        privileges,
        roles,
        features,
        superadmin,
    } as unknown as Omit<AuthData, 'token'>;

    const result = render(
        <AuthContext.Provider
            value={{
                token,
                authData,
                login: async () => true,
                logout: () => {},
            }}
        >
            <SnackbarContext.Provider value={{ showSnackbar }}>
                <BrowserRouter>{ui}</BrowserRouter>
            </SnackbarContext.Provider>
        </AuthContext.Provider>
    );
    return { ...result, showSnackbar };
};
