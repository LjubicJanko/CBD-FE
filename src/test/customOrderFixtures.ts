import { PublicTenant } from '../api/services/publicTenant';
import { CustomOrder } from '../types/CustomOrder';
import { OrderTracking } from '../types/Order';
import {
    Draft,
    emptyDraft,
    newRow,
    withEntries,
} from '../util/customOrder/draft';

export const buildTenant = (
    features: string[] = ['custom-order']
): PublicTenant => ({
    name: 'Acme',
    slug: 'acme',
    logoUrl: null,
    socialLink: null,
    features,
    accentColor: null,
    backgroundColor: null,
    textColor: null,
    mutedTextColor: null,
    subtleTextColor: null,
});

export const CONTACT = {
    fullName: 'Marko Markovic',
    phoneNumber: '0601234567',
    address: 'Main 1',
    city: 'Nis',
    zipCode: '18000',
};

export const playerRows = (...rows: [string, string, 'M' | 'L'][]) => ({
    named: true,
    rows: rows.map(([name, number, size]) => ({
        ...newRow(size),
        name,
        number,
    })),
    quantities: {},
});

export const buildDraft = (changes: Partial<Draft> = {}): Draft =>
    withEntries({
        ...emptyDraft(),
        sport: 'FOOTBALL',
        itemType: 'JERSEY',
        designType: 'TEMPLATE',
        templates: { HOME_PLAYER: 'fb-classic-stripes' },
        entries: { HOME_PLAYER: playerRows(['Petrovic', '10', 'M']) },
        teamName: 'Falcons',
        contact: CONTACT,
        ...changes,
    });

export const buildCustomOrder = (
    changes: Partial<CustomOrder> = {}
): CustomOrder => ({
    sport: 'FOOTBALL',
    itemType: 'FULL_KIT',
    designType: 'TEMPLATE',
    designBrief: null,
    printTeamName: false,
    designs: [
        {
            variant: 'HOME',
            kitRole: 'PLAYER',
            templateKey: 'fb-classic-stripes',
            templateName: 'Classic stripes',
            lines: [
                {
                    size: 'M',
                    quantity: 1,
                    playerName: 'Petrovic',
                    number: '10',
                },
            ],
        },
    ],
    hasLogo: true,
    hasReference: false,
    ...changes,
});

export const buildTracked = (
    changes: Partial<OrderTracking> = {}
): OrderTracking => ({
    id: 7,
    trackingId: 'ABCD1234',
    name: 'Falcons',
    description: 'Football full kit',
    status: 'PENDING',
    postalService: '',
    postalCode: '',
    plannedEndingDate: null,
    lastUpdatedDate: '2026-12-20',
    legalEntity: false,
    amountLeftToPay: 0,
    editable: true,
    customerOrder: true,
    customOrder: buildCustomOrder(),
    executionStatus: 'ACTIVE',
    contactInfo: CONTACT,
    ...changes,
});
