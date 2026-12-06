import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_DATE_FORMAT, defaultPlannedEndingDate } from './date';

describe('defaultPlannedEndingDate', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('is today plus two weeks, evaluated on every call', () => {
        vi.setSystemTime(new Date('2026-12-06T10:00:00'));
        expect(defaultPlannedEndingDate().format(API_DATE_FORMAT)).toBe(
            '2026-12-20'
        );

        vi.setSystemTime(new Date('2026-12-07T10:00:00'));
        expect(defaultPlannedEndingDate().format(API_DATE_FORMAT)).toBe(
            '2026-12-21'
        );
    });
});
