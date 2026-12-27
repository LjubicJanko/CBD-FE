import { Sport } from '../../types/CustomOrder';

export const VIEW_BOX = '-70 0 640 730';

export const TORSO: Record<Sport, string> = {
    FOOTBALL:
        'M90 40L185 12Q250 75 315 12L410 40 420 230 425 705Q250 725 75 705L80 230z',
    BASKETBALL:
        'M135 22L185 12Q250 125 315 12L365 22Q352 200 428 268L425 705Q250 725 75 705L72 268Q148 200 135 22z',
};

export const COLLAR: Record<Sport, string> = {
    FOOTBALL: 'M185 12Q250 75 315 12',
    BASKETBALL: 'M185 12Q250 125 315 12',
};

export const ARMHOLES = 'M135 22Q148 200 72 268M365 22Q352 200 428 268';

export const SLEEVES = [
    { d: 'M90 40L-55 165 -5 275 85 205z', x: -55, width: 145 },
    { d: 'M410 40L555 165 505 275 415 205z', x: 410, width: 145 },
];
