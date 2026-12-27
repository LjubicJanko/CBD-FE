import { describe, expect, it } from 'vitest';
import {
    buildDraft,
    CONTACT,
    playerRows,
} from '../../test/customOrderFixtures';
import { SIZES } from '../../types/CustomOrder';
import { MAX_ROWS } from './draft';
import { validateContact, validateStep } from './validation';

const quantities = (values: Record<string, string>) =>
    buildDraft({
        entries: {
            HOME_PLAYER: {
                named: false,
                rows: [],
                quantities: values,
            },
        },
    });

describe('Sizes without names', () => {
    it('offers only XS to XXXL, each from 1 to 500', () => {
        expect(SIZES).toEqual(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']);
        expect(validateStep('players', quantities({ M: '500' }))).toEqual({});
        expect(
            validateStep('players', quantities({ M: '501' }))
        ).toHaveProperty(['qty.HOME_PLAYER.M']);
        expect(validateStep('players', quantities({}))).toHaveProperty([
            'lines.HOME_PLAYER',
        ]);
    });
});

describe('Players with names and numbers', () => {
    it('limits names, numbers and rows', () => {
        const long = buildDraft({
            entries: {
                HOME_PLAYER: playerRows(['x'.repeat(21), '123', 'M']),
            },
        });
        expect(Object.keys(validateStep('players', long))).toEqual([
            'row.HOME_PLAYER.0.name',
            'row.HOME_PLAYER.0.number',
        ]);
        const many = buildDraft({
            entries: {
                HOME_PLAYER: playerRows(
                    ...Array.from(
                        { length: MAX_ROWS + 1 },
                        () => ['', '', 'M'] as ['', '', 'M']
                    )
                ),
            },
        });
        expect(validateStep('players', many)).toHaveProperty([
            'lines.HOME_PLAYER',
        ]);
    });
});

describe('Contact details', () => {
    it('applies the phone, postal code and length rules', () => {
        expect(validateContact(CONTACT)).toEqual({});
        expect(
            validateContact({
                fullName: 'x'.repeat(256),
                phoneNumber: 'abc',
                address: '',
                city: 'x'.repeat(255),
                zipCode: '12',
            })
        ).toEqual({
            'contact.fullName': 'customOrder.error.tooLong',
            'contact.phoneNumber': 'validation.invalid.phone',
            'contact.address': 'validation.required.address',
            'contact.zipCode': 'validation.invalid.zipCode',
        });
    });
});

describe('Phone and postal code as they are sent', () => {
    it.each(['12345 ', '      '])('rejects the phone "%s"', (phoneNumber) => {
        expect(validateContact({ ...CONTACT, phoneNumber })).toHaveProperty([
            'contact.phoneNumber',
        ]);
    });

    it('ignores surrounding spaces in a valid value', () => {
        expect(
            validateContact({
                ...CONTACT,
                phoneNumber: ' 060123 ',
                zipCode: ' 18000 ',
            })
        ).toEqual({});
    });
});

describe('Design step', () => {
    it('requires a team name of at most 100 characters and one brief of at most 2000 for custom', () => {
        expect(
            validateStep('design', buildDraft({ teamName: 'x'.repeat(101) }))
        ).toHaveProperty('teamName');
        const custom = buildDraft({ designType: 'CUSTOM', templates: {} });
        expect(Object.keys(validateStep('design', custom))).toEqual(['brief']);
        expect(
            validateStep('design', { ...custom, brief: 'x'.repeat(2001) })
        ).toHaveProperty('brief');
    });
});

describe('Limits are inclusive', () => {
    it('accepts a name of exactly 20 characters', () => {
        const draft = buildDraft({
            entries: {
                HOME_PLAYER: playerRows(['x'.repeat(20), '1', 'M']),
            },
        });
        expect(validateStep('players', draft)).toEqual({});
    });

    it('accepts exactly 100 rows', () => {
        const draft = buildDraft({
            entries: {
                HOME_PLAYER: playerRows(
                    ...Array.from(
                        { length: 100 },
                        () => ['', '', 'M'] as ['', '', 'M']
                    )
                ),
            },
        });
        expect(validateStep('players', draft)).toEqual({});
    });
});

describe('The home kit is required', () => {
    it('needs a role even without an away kit', () => {
        const draft = buildDraft({
            away: false,
            roles: { HOME: [], AWAY: ['PLAYER'] },
        });
        expect(validateStep('kits', draft)).toHaveProperty(['roles.HOME']);
    });
});
