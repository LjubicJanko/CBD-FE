import { act, render, screen, waitFor } from '@testing-library/react';
import { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { notificationService } from '../../api';
import { buildNotification } from '../../test/notificationFixtures';
import { AuthData } from '../../types/Auth';
import AuthContext from '../AuthProvider/Auth.context';
import NotificationsContext, {
    NotificationsContextValue,
} from './Notifications.context';
import NotificationsProvider from './Notifications.provider';

let latest: NotificationsContextValue;

const Probe = () => {
    latest = useContext(NotificationsContext);
    return (
        <div data-testid="state">{`${latest.enabled}:${latest.unreadCount}`}</div>
    );
};

const renderProvider = ({
    token = 'token',
    features = ['orders'],
    count = 0,
}: { token?: string | null; features?: string[]; count?: number } = {}) => {
    const getUnreadCount = vi
        .spyOn(notificationService, 'getUnreadCount')
        .mockResolvedValue({ count });
    render(
        <AuthContext.Provider
            value={{
                token: token as string,
                authData: {
                    privileges: [],
                    roles: [],
                    features,
                } as unknown as Omit<AuthData, 'token'>,
                login: async () => true,
                logout: () => {},
            }}
        >
            <NotificationsProvider>
                <Probe />
            </NotificationsProvider>
        </AuthContext.Provider>
    );
    return { getUnreadCount };
};

const state = () => screen.getByTestId('state').textContent;

afterEach(() => vi.restoreAllMocks());

describe('Order change notifications: provider', () => {
    it('Deleting a read notification leaves the unread count alone', async () => {
        renderProvider({ count: 3 });
        await waitFor(() => expect(state()).toBe('true:3'));
        vi.spyOn(notificationService, 'deleteNotification').mockResolvedValue();

        await act(() =>
            latest.remove(buildNotification({ id: 2, read: true }))
        );
        expect(state()).toBe('true:3');

        await act(() =>
            latest.remove(buildNotification({ id: 3, read: false }))
        );
        expect(state()).toBe('true:2');
    });

    it('The unread count never goes below zero', async () => {
        renderProvider({ count: 0 });
        await waitFor(() => expect(state()).toBe('true:0'));
        vi.spyOn(notificationService, 'deleteNotification').mockResolvedValue();

        await act(() => latest.remove(buildNotification({ read: false })));
        expect(state()).toBe('true:0');
    });

    it.each([
        ['a token but no orders feature', 'token', []],
        ['the orders feature but no token', null, ['orders']],
    ])('Stays idle with %s', async (_label, token, features) => {
        const { getUnreadCount } = renderProvider({
            token,
            features,
            count: 4,
        });
        await act(async () => {});
        expect(getUnreadCount).not.toHaveBeenCalled();
        expect(state()).toBe('false:0');
    });
});
