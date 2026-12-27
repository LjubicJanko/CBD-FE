import { AxiosError, AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { toRequestFailure } from './requestError';

const refused = (status: number, description = '') =>
    new AxiosError('refused', undefined, undefined, undefined, {
        status,
        data: { description },
    } as AxiosResponse);

describe('Server refusal', () => {
    it.each([
        [403, 'unavailable'],
        [404, 'notFound'],
        [409, 'conflict'],
        [410, 'notFound'],
        [413, 'tooLarge'],
        [415, 'general'],
        [429, 'limit'],
    ])('answering %i gives %s', (status, kind) => {
        expect(toRequestFailure(refused(status))).toEqual({ kind });
    });

    it('maps a 400 to its field when it can', () => {
        expect(toRequestFailure(refused(400, 'name: blank'))).toMatchObject({
            field: 'teamName',
        });
        expect(toRequestFailure(refused(400, 'designs[0].lines: bad'))).toEqual(
            { kind: 'invalid' }
        );
    });

    it.each([
        [
            'Phone number is required and must match format: digits, +, spaces, or dashes (6-20 chars)',
            'contact.phoneNumber',
        ],
        ['Zip code is required and must be 4-6 digits', 'contact.zipCode'],
        ['Full name is required', 'contact.fullName'],
        ['City must be at most 255 characters', 'contact.city'],
        ['Address is required', 'contact.address'],
    ])('maps "%s" to %s', (description, field) => {
        expect(toRequestFailure(refused(400, description))).toMatchObject({
            field,
        });
    });

    it('treats a missing response as a network failure', () => {
        expect(toRequestFailure(new AxiosError('offline'))).toEqual({
            kind: 'network',
        });
    });
});
