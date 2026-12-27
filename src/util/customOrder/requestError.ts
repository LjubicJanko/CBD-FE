import axios from 'axios';

export type RequestFailure = {
    kind:
        | 'network'
        | 'invalid'
        | 'unavailable'
        | 'notFound'
        | 'conflict'
        | 'tooLarge'
        | 'limit'
        | 'general';
    field?: string;
    fieldMessageKey?: string;
};

const SERVER_FIELDS: [RegExp, () => [string, string]][] = [
    [/(^|; )name:/, () => ['teamName', 'customOrder.error.field']],
    [/designBrief:/, () => ['brief', 'customOrder.error.field']],
    [
        /^Phone number is required/,
        () => ['contact.phoneNumber', 'validation.invalid.phone'],
    ],
    [
        /^Zip code is required/,
        () => ['contact.zipCode', 'validation.invalid.zipCode'],
    ],
    [
        /^Full name (is required|must be)/,
        () => ['contact.fullName', 'customOrder.error.field'],
    ],
    [
        /^City (is required|must be)/,
        () => ['contact.city', 'customOrder.error.field'],
    ],
    [
        /^Address (is required|must be)/,
        () => ['contact.address', 'customOrder.error.field'],
    ],
];

const KINDS: Record<number, RequestFailure['kind']> = {
    400: 'invalid',
    403: 'unavailable',
    404: 'notFound',
    409: 'conflict',
    410: 'notFound',
    413: 'tooLarge',
    429: 'limit',
};

export const toRequestFailure = (error: unknown): RequestFailure => {
    if (!axios.isAxiosError(error)) return { kind: 'general' };
    if (!error.response) return { kind: 'network' };
    const kind = KINDS[error.response.status] ?? 'general';
    if (kind !== 'invalid') return { kind };
    const description = String(error.response.data?.description ?? '');
    for (const [pattern, resolve] of SERVER_FIELDS) {
        if (pattern.test(description)) {
            const [field, fieldMessageKey] = resolve();
            return { kind, field, fieldMessageKey };
        }
    }
    return { kind };
};
