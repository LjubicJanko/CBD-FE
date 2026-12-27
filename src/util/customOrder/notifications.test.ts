import { describe, expect, it } from 'vitest';
import en from '../../../public/locales/en/translation.json';
import rs from '../../../public/locales/rs/translation.json';
import { AppNotification } from '../../types/Notification';
import {
    getNotificationLink,
    getNotificationMessageKey,
} from '../notifications';

const notification = {
    type: 'CUSTOMER_ORDER_REQUESTED',
    orderId: 9,
    historyId: 3,
} as AppNotification;

describe('New request notification', () => {
    it('has its own message, preference label and a link to the order', () => {
        const key = getNotificationMessageKey(notification);
        expect(key).toBe('customer-order-requested');
        [en, rs].forEach((locale) => {
            expect(locale.notifications.message).toHaveProperty(key);
            expect(locale.notifications.type).toHaveProperty(
                'CUSTOMER_ORDER_REQUESTED'
            );
        });
        expect(getNotificationLink(notification)).toBe(
            '/dashboard?orderId=9&historyId=3'
        );
    });
});
