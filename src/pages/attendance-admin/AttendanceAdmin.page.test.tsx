import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import privateClient from '../../api/privateClient';
import { renderWithProviders } from '../../test/renderWithProviders';
import AttendanceAdminPage from './AttendanceAdmin.page';

const EMPLOYEES = [
    { id: 7, fullName: 'Ana Anic', username: 'ana' },
    { id: 9, fullName: 'Pera Peric', username: 'pera' },
];

const setup = (privileges: string[]) => {
    const get = vi
        .spyOn(privateClient, 'get')
        .mockImplementation(async (url) => {
            if (url === '/attendance/employees') return { data: EMPLOYEES };
            if (url === '/attendance')
                return { data: { data: [], total: 0, totalElements: 0 } };
            if (url === '/locations') return { data: [] };
            throw new Error(`Unexpected request: ${url}`);
        });
    renderWithProviders(<AttendanceAdminPage />, {
        privileges,
        features: ['attendance'],
    });
    return get;
};

const openEmployeeFilter = async () => {
    await waitFor(() =>
        expect(privateClient.get).toHaveBeenCalledWith('/attendance/employees')
    );
    await userEvent.click(screen.getAllByRole('combobox')[0]);
};

describe('Attendance overview employees', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('fills the employee filter from the attendance employee list', async () => {
        const get = setup(['attendance-view-all']);
        await openEmployeeFilter();

        expect(
            await screen.findByRole('option', { name: 'Ana Anic' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('option', { name: 'Pera Peric' })
        ).toBeInTheDocument();
        expect(get.mock.calls.map(([url]) => url)).not.toContain(
            '/profile/admin/allUsers'
        );
    });

    it('filters the sessions by the chosen employee', async () => {
        const get = setup(['attendance-view-all']);
        await openEmployeeFilter();
        await userEvent.click(
            await screen.findByRole('option', { name: 'Pera Peric' })
        );

        await waitFor(() =>
            expect(get).toHaveBeenCalledWith(
                '/attendance',
                expect.objectContaining({
                    params: expect.objectContaining({ userId: 9 }),
                })
            )
        );
    });

    it('offers the same employees in the manual entry dialog', async () => {
        setup(['attendance-view-all', 'attendance-edit']);
        await waitFor(() =>
            expect(privateClient.get).toHaveBeenCalledWith(
                '/attendance/employees'
            )
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Create entry' })
        );
        const dialog = await screen.findByRole('dialog');
        await userEvent.click(within(dialog).getAllByRole('combobox')[0]);

        expect(
            await screen.findByRole('option', { name: 'Ana Anic (ana)' })
        ).toBeInTheDocument();
    });
});
