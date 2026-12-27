export const RESERVED_SLUGS = [
    'platform',
    'login',
    'dashboard',
    'profile',
    'reports',
    'createOrder',
    'track',
    'order-extension',
    'custom-order',
    'select-tenant',
    'api',
    'public',
    'banners',
    'orders',
    'orderExtend',
    'assets',
    'locales',
];

export const isReservedSlug = (slug: string | null | undefined): boolean =>
    Boolean(slug) && RESERVED_SLUGS.includes(slug as string);
