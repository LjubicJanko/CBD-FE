import { describe, expect, it } from 'vitest';
import en from '../../../public/locales/en/translation.json';
import rs from '../../../public/locales/rs/translation.json';
import { buildDraft } from '../../test/customOrderFixtures';
import { layoutText } from './layout';
import { previewLook } from './previewLook';
import { TEMPLATES, templatesFor } from './templates';

describe('Demo templates', () => {
    it('has 4 football player, 2 goalkeeper and 3 basketball templates', () => {
        expect(templatesFor('FOOTBALL', 'PLAYER')).toHaveLength(4);
        expect(templatesFor('FOOTBALL', 'GOALKEEPER')).toHaveLength(2);
        expect(templatesFor('BASKETBALL', 'PLAYER')).toHaveLength(3);
    });

    it('has fixed colors, a fixed logo position, a valid key and a name in both languages', () => {
        TEMPLATES.forEach((template) => {
            expect(template.key).toMatch(/^[a-z0-9-]{1,50}$/);
            expect(template.base).toMatch(/^#[0-9a-f]{6}$/);
            expect(template.logo.size).toBeGreaterThan(0);
            expect(en.customOrder.template).toHaveProperty(template.key);
            expect(rs.customOrder.template).toHaveProperty(template.key);
        });
    });
});

describe('3D preview follows the form', () => {
    it('uses the chosen template, team name and focused player', () => {
        const look = previewLook(
            buildDraft({ printTeamName: true }),
            'HOME_PLAYER',
            0
        );
        expect(look).toMatchObject({
            sport: 'FOOTBALL',
            teamName: 'Falcons',
            playerName: 'Petrovic',
            number: '10',
        });
        expect(look.template.key).toBe('fb-classic-stripes');
    });

    it('shows a neutral shirt for a custom design', () => {
        expect(
            previewLook(buildDraft({ designType: 'CUSTOM' }), 'HOME_PLAYER', 0)
                .template.key
        ).toBe('neutral');
    });

    it('draws the name and number on the back and the team name on the front', () => {
        const text = { teamName: 'Falcons', playerName: 'Ana', number: '7' };
        expect(
            layoutText('FOOTBALL', 'back', text).map((item) => item.text)
        ).toEqual(['ANA', '7']);
        expect(
            layoutText('FOOTBALL', 'front', text).map((item) => item.text)
        ).toEqual(['FALCONS', '7']);
    });
});
