import { KitRole, Sport } from '../../types/CustomOrder';

export type Shape = { d: string; fill: string };

export type LogoBox = { x: number; y: number; size: number };

export type JerseyTemplate = {
    key: string;
    sport: Sport;
    kitRole: KitRole;
    base: string;
    front: Shape[];
    back: Shape[];
    sleeves: [Shape[], Shape[]];
    trim: string;
    ink: string;
    inkOutline: string;
    logo: LogoBox;
};

const rect = (
    x: number,
    y: number,
    width: number,
    height: number,
    fill: string
): Shape => ({ d: `M${x} ${y}h${width}v${height}h-${width}z`, fill });

const path = (d: string, fill: string): Shape => ({ d, fill });

const repeat = (count: number, shape: (i: number) => Shape): Shape[] =>
    Array.from({ length: count }, (_, i) => shape(i));

const FOOTBALL_LOGO: LogoBox = { x: 335, y: 190, size: 78 };
const BASKETBALL_LOGO: LogoBox = { x: 312, y: 190, size: 62 };

const cuff = (fill: string): Shape => rect(0, 188, 380, 32, fill);

const stripes = repeat(4, (i) => rect(36 + i * 122, 0, 61, 720, '#f4f1ea'));

const hoops = repeat(5, (i) => rect(0, 130 + i * 124, 500, 62, '#eef3e2'));

const shards = [
    path('M0 720V430l150 120 90-150 110 170 150-220v370z', '#3f4a1f'),
    path('M0 720V560l110 70 120-130 90 140 180-190v270z', '#d4ff00'),
    path('M60 720l130-120 60 120zM330 720l110-130 20 130z', '#151515'),
];

const chevrons = repeat(3, (i) =>
    path(
        `M0 ${430 + i * 95}L250 ${540 + i * 95}L500 ${430 + i * 95}v44L250 ${
            584 + i * 95
        }L0 ${474 + i * 95}z`,
        '#1d1d1d'
    )
);

const sidePanels = (fill: string): Shape[] => [
    path('M0 200h105l35 520H0z', fill),
    path('M500 200h-105l-35 520h140z', fill),
];

const waves = (top: string, bottom: string): Shape[] => [
    path('M0 500C90 440 170 560 260 510S420 440 500 490v230H0z', top),
    path('M0 590C100 540 180 650 280 600S430 550 500 590v130H0z', bottom),
];

export const TEMPLATES: JerseyTemplate[] = [
    {
        key: 'fb-classic-stripes',
        sport: 'FOOTBALL',
        kitRole: 'PLAYER',
        base: '#c8102e',
        front: stripes,
        back: stripes,
        sleeves: [[cuff('#151515')], [cuff('#151515')]],
        trim: '#151515',
        ink: '#ffffff',
        inkOutline: '#151515',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'fb-meadow-hoops',
        sport: 'FOOTBALL',
        kitRole: 'PLAYER',
        base: '#0b7a43',
        front: hoops,
        back: hoops,
        sleeves: [
            [rect(0, 90, 380, 56, '#eef3e2'), cuff('#06351d')],
            [rect(0, 90, 380, 56, '#eef3e2'), cuff('#06351d')],
        ],
        trim: '#06351d',
        ink: '#ffffff',
        inkOutline: '#06351d',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'fb-skyline-sash',
        sport: 'FOOTBALL',
        kitRole: 'PLAYER',
        base: '#f7f7f4',
        front: [
            path('M-20 90L90 20 520 500v150z', '#d2122e'),
            path('M-20 255v-30L510 705v35z', '#1c2f6b'),
        ],
        back: [rect(0, 640, 500, 26, '#d2122e')],
        sleeves: [[cuff('#1c2f6b')], [cuff('#d2122e')]],
        trim: '#1c2f6b',
        ink: '#1c2f6b',
        inkOutline: '#ffffff',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'fb-night-shards',
        sport: 'FOOTBALL',
        kitRole: 'PLAYER',
        base: '#151515',
        front: shards,
        back: shards,
        sleeves: [
            [path('M0 220v-70l130-50 100 60 150-70v130z', '#d4ff00')],
            [path('M0 220v-70l130-50 100 60 150-70v130z', '#d4ff00')],
        ],
        trim: '#d4ff00',
        ink: '#ffffff',
        inkOutline: '#151515',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'gk-volt-chevron',
        sport: 'FOOTBALL',
        kitRole: 'GOALKEEPER',
        base: '#ff7a1a',
        front: chevrons,
        back: chevrons,
        sleeves: [
            [rect(0, 120, 380, 100, '#1d1d1d')],
            [rect(0, 120, 380, 100, '#1d1d1d')],
        ],
        trim: '#1d1d1d',
        ink: '#ffffff',
        inkOutline: '#1d1d1d',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'gk-deep-violet',
        sport: 'FOOTBALL',
        kitRole: 'GOALKEEPER',
        base: '#4b2a7b',
        front: [...sidePanels('#14b8a6'), ...waves('#361d5c', '#14b8a6')],
        back: [...sidePanels('#14b8a6'), ...waves('#361d5c', '#14b8a6')],
        sleeves: [[cuff('#14b8a6')], [cuff('#14b8a6')]],
        trim: '#14b8a6',
        ink: '#ffffff',
        inkOutline: '#25123f',
        logo: FOOTBALL_LOGO,
    },
    {
        key: 'bb-court-classic',
        sport: 'BASKETBALL',
        kitRole: 'PLAYER',
        base: '#f5f5f2',
        front: [
            rect(78, 0, 24, 720, '#1746a2'),
            rect(108, 0, 10, 720, '#e8b923'),
            rect(398, 0, 24, 720, '#1746a2'),
            rect(382, 0, 10, 720, '#e8b923'),
        ],
        back: [
            rect(78, 0, 24, 720, '#1746a2'),
            rect(398, 0, 24, 720, '#1746a2'),
        ],
        sleeves: [[], []],
        trim: '#1746a2',
        ink: '#1746a2',
        inkOutline: '#e8b923',
        logo: BASKETBALL_LOGO,
    },
    {
        key: 'bb-midnight-gold',
        sport: 'BASKETBALL',
        kitRole: 'PLAYER',
        base: '#12141f',
        front: [
            path('M0 520L250 640 500 520v60L250 700 0 580z', '#e8b923'),
            path('M0 600L250 720H180L0 634z', '#6d28d9'),
            path('M500 600L250 720h70l180-86z', '#6d28d9'),
        ],
        back: [rect(0, 610, 500, 36, '#e8b923')],
        sleeves: [[], []],
        trim: '#e8b923',
        ink: '#e8b923',
        inkOutline: '#4c1d95',
        logo: BASKETBALL_LOGO,
    },
    {
        key: 'bb-fire-wave',
        sport: 'BASKETBALL',
        kitRole: 'PLAYER',
        base: '#c81e1e',
        front: waves('#f97316', '#facc15'),
        back: waves('#f97316', '#facc15'),
        sleeves: [[], []],
        trim: '#facc15',
        ink: '#ffffff',
        inkOutline: '#7f1d1d',
        logo: BASKETBALL_LOGO,
    },
];

export const neutralTemplate = (sport: Sport): JerseyTemplate => ({
    key: 'neutral',
    sport,
    kitRole: 'PLAYER',
    base: '#d8d8d8',
    front: [],
    back: [],
    sleeves: [[], []],
    trim: '#9a9a9a',
    ink: '#222222',
    inkOutline: '#ffffff',
    logo: sport === 'BASKETBALL' ? BASKETBALL_LOGO : FOOTBALL_LOGO,
});

export const findTemplate = (
    key: string | null | undefined
): JerseyTemplate | undefined =>
    TEMPLATES.find((template) => template.key === key);

export const templatesFor = (
    sport: Sport,
    kitRole: KitRole
): JerseyTemplate[] =>
    TEMPLATES.filter(
        (template) => template.sport === sport && template.kitRole === kitRole
    );
