import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/renderWithProviders';
import CreateOrderPage from './CreateOrder.page';

describe('Active orders management: create order default date', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('Create order uses the shared default date helper', () => {
        // The page module was imported before "today" was set, so a default
        // computed at import time would not match.
        vi.setSystemTime(new Date('2026-12-06T10:00:00'));

        renderWithProviders(<CreateOrderPage />);

        expect(screen.getByLabelText('Expected')).toHaveValue('20.12.2026');
    });
});
