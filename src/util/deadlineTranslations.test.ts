import { describe, expect, it } from 'vitest';
import en from '../../public/locales/en/translation.json';
import rs from '../../public/locales/rs/translation.json';

const deadlineTexts = (locale: typeof en | typeof rs) => ({
    ...locale.deadline,
    messageAtRisk: locale.notifications.message['deadline-at-risk'],
    messageLate: locale.notifications.message['deadline-late'],
    typeAtRisk: locale.notifications.type.ORDER_AT_RISK,
    typeLate: locale.notifications.type.ORDER_LATE,
});

describe('Late order warnings: translations', () => {
    it('en texts', () => {
        expect(deadlineTexts(en)).toEqual({
            toggle: 'Late: {{LATE}} · Due soon: {{AT_RISK}}',
            'filter-chip': 'Late or due soon',
            late: 'Past the expected completion date',
            'at-risk': 'Expected completion date is close',
            messageAtRisk: 'Order {{ORDER}} is due soon ({{DATE}})',
            messageLate: 'Order {{ORDER}} is late (expected {{DATE}})',
            typeAtRisk: 'Orders due soon',
            typeLate: 'Late orders',
        });
    });

    it('rs texts', () => {
        expect(deadlineTexts(rs)).toEqual({
            toggle: 'Kasni: {{LATE}} · Uskoro ističe: {{AT_RISK}}',
            'filter-chip': 'Kasne ili uskoro ističu',
            late: 'Prekoračen rok završetka',
            'at-risk': 'Rok za završetak uskoro ističe',
            messageAtRisk: 'Porudžbini {{ORDER}} uskoro ističe rok ({{DATE}})',
            messageLate: 'Porudžbina {{ORDER}} kasni (rok: {{DATE}})',
            typeAtRisk: 'Porudžbine kojima uskoro ističe rok',
            typeLate: 'Porudžbine koje kasne',
        });
    });
});
