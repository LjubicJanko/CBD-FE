import { describe, expect, it } from 'vitest';
import { buildDraft, playerRows } from '../../test/customOrderFixtures';
import { offersCustomOrders, applyFeatureToggle, Feature } from '../features';
import { isReservedSlug } from '../reservedSlugs';
import {
    activeKits,
    canCopyFromHome,
    changeDesignType,
    changeSport,
    copyFromHome,
    discardsEntries,
    draftFromOrder,
    repeatedNumbers,
    setAway,
    setNamed,
    toggleRole,
    toLines,
} from './draft';
import { buildCustomOrder } from '../../test/customOrderFixtures';

describe('Feature flag and slug', () => {
    it('"custom-order" is a reserved slug that depends on "orders"', () => {
        expect(isReservedSlug('custom-order')).toBe(true);
        expect(applyFeatureToggle([], Feature.CUSTOM_ORDER, true)).toEqual([]);
        expect(
            applyFeatureToggle(
                ['orders', 'custom-order'],
                Feature.ORDERS,
                false
            )
        ).toEqual([]);
        expect(offersCustomOrders(['banners'])).toBe(false);
        expect(offersCustomOrders(['custom-order'])).toBe(true);
    });
});

describe('Kits and roles', () => {
    it('football offers player and goalkeeper for home and an optional away kit', () => {
        const draft = toggleRole(buildDraft(), 'HOME', 'GOALKEEPER', true);
        expect(activeKits(draft)).toEqual(['HOME_PLAYER', 'HOME_GOALKEEPER']);
        expect(activeKits(setAway(draft, true))).toEqual([
            'HOME_PLAYER',
            'HOME_GOALKEEPER',
            'AWAY_PLAYER',
        ]);
    });

    it('basketball offers player only', () => {
        const football = toggleRole(buildDraft(), 'HOME', 'GOALKEEPER', true);
        const basketball = changeSport(football, 'BASKETBALL');
        expect(activeKits(basketball)).toEqual(['HOME_PLAYER']);
        expect(discardsEntries(football, basketball)).toBe(true);
    });
});

describe('Copy players and sizes from home', () => {
    it('copies the lines of the same role only', () => {
        let draft = setAway(
            toggleRole(buildDraft(), 'HOME', 'GOALKEEPER', true),
            true
        );
        draft = {
            ...draft,
            entries: {
                ...draft.entries,
                HOME_GOALKEEPER: playerRows(['Keeper', '1', 'L']),
            },
        };
        const copied = copyFromHome(draft, 'AWAY_PLAYER');
        expect(toLines(copied)).toEqual(toLines(draft.entries.HOME_PLAYER));
        expect(copied.rows[0].id).not.toBe(
            draft.entries.HOME_PLAYER?.rows[0].id
        );
    });

    it('is not offered for a role that has no home lines', () => {
        const draft = setAway(buildDraft({ entries: {} }), true);
        expect(canCopyFromHome(draft, 'AWAY_PLAYER')).toBe(false);
        expect(
            canCopyFromHome(setAway(buildDraft(), true), 'AWAY_PLAYER')
        ).toBe(true);
    });
});

describe('Repeated numbers', () => {
    it('are reported within one kit across roles but not between home and away', () => {
        const draft = setAway(
            toggleRole(buildDraft(), 'HOME', 'GOALKEEPER', true),
            true
        );
        const same = playerRows(['A', '10', 'M']);
        expect(
            repeatedNumbers(
                { ...draft, entries: { HOME_PLAYER: same, AWAY_PLAYER: same } },
                'HOME'
            )
        ).toEqual([]);
        expect(
            repeatedNumbers(
                {
                    ...draft,
                    entries: { HOME_PLAYER: same, HOME_GOALKEEPER: same },
                },
                'HOME'
            )
        ).toEqual(['10']);
    });

    it('keeps "0" and "00" different', () => {
        const draft = buildDraft({
            entries: {
                HOME_PLAYER: playerRows(['A', '0', 'M'], ['B', '00', 'M']),
            },
        });
        expect(repeatedNumbers(draft, 'HOME')).toEqual([]);
    });
});

describe('Changes that discard entries', () => {
    it('flags the design type, away kit and role changes only when something is lost', () => {
        const draft = setAway(buildDraft(), true);
        expect(discardsEntries(draft, changeDesignType(draft, 'CUSTOM'))).toBe(
            true
        );
        expect(discardsEntries(draft, setAway(draft, false))).toBe(false);
        const filled = {
            ...draft,
            entries: {
                ...draft.entries,
                AWAY_PLAYER: playerRows(['A', '2', 'M']),
            },
        };
        expect(discardsEntries(filled, setAway(filled, false))).toBe(true);
    });

    it('flags switching names off but keeps the sizes', () => {
        const named = playerRows(['A', '2', 'M'], ['', '', 'M']);
        const off = setNamed(named, false);
        expect(off.discards).toBe(true);
        expect(off.entries.quantities).toEqual({ M: '2' });
        expect(setNamed(off.entries, true).discards).toBe(false);
        expect(setNamed(off.entries, true).entries.rows).toHaveLength(2);
    });
});

describe('Editing an existing request', () => {
    it('rebuilds the draft with the same variant and kit role set', () => {
        const draft = draftFromOrder(buildCustomOrder(), 'Falcons', undefined);
        expect(activeKits(draft)).toEqual(['HOME_PLAYER']);
        expect(toLines(draft.entries.HOME_PLAYER)).toEqual(
            buildCustomOrder().designs[0].lines
        );
    });
});

describe('Copying a goalkeeper kit from home', () => {
    it('takes the home goalkeeper lines, not the player lines', () => {
        let draft = setAway(
            toggleRole(buildDraft(), 'HOME', 'GOALKEEPER', true),
            true
        );
        draft = toggleRole(draft, 'AWAY', 'GOALKEEPER', true);
        draft = {
            ...draft,
            entries: {
                ...draft.entries,
                HOME_GOALKEEPER: playerRows(['Keeper', '1', 'L']),
            },
        };
        expect(toLines(copyFromHome(draft, 'AWAY_GOALKEEPER'))).toEqual([
            { size: 'L', quantity: 1, playerName: 'Keeper', number: '1' },
        ]);
    });
});
