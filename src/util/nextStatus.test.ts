import { describe, expect, it } from 'vitest';
import { getNextStatus } from './util';

describe('Next status of a customer order', () => {
    it('is Design only from Pending and then follows the usual stages', () => {
        expect(getNextStatus('PENDING', true)).toBe('DESIGN');
        expect(getNextStatus('DESIGN', true)).toBe('PRINT_READY');
        expect(getNextStatus('PRINT_READY', true)).toBe('PRINTING');
    });
});
