import { Sport } from '../../types/CustomOrder';

export type Side = 'front' | 'back';

export type JerseyText = {
    teamName?: string;
    playerName?: string;
    number?: string;
};

export type TextItem = {
    id: 'teamName' | 'playerName' | 'number' | 'chestNumber';
    text: string;
    x: number;
    y: number;
    size: number;
    maxWidth: number;
};

export const PANEL_WIDTH = 500;
export const PANEL_HEIGHT = 720;
export const FONT_FAMILY = "'Afacad', Impact, sans-serif";

const CENTER = PANEL_WIDTH / 2;

export const layoutText = (
    sport: Sport,
    side: Side,
    { teamName, playerName, number }: JerseyText
): TextItem[] => {
    const basketball = sport === 'BASKETBALL';
    const items: TextItem[] =
        side === 'back'
            ? [
                  {
                      id: 'playerName',
                      text: (playerName ?? '').toUpperCase(),
                      x: CENTER,
                      y: basketball ? 205 : 175,
                      size: basketball ? 58 : 68,
                      maxWidth: basketball ? 230 : 300,
                  },
                  {
                      id: 'number',
                      text: number ?? '',
                      x: CENTER,
                      y: 430,
                      size: basketball ? 220 : 270,
                      maxWidth: 300,
                  },
              ]
            : [
                  {
                      id: 'teamName',
                      text: (teamName ?? '').toUpperCase(),
                      x: CENTER,
                      y: 330,
                      size: 60,
                      maxWidth: 180,
                  },
                  {
                      id: basketball ? 'number' : 'chestNumber',
                      text: number ?? '',
                      x: basketball ? CENTER : 170,
                      y: basketball ? 470 : 225,
                      size: basketball ? 150 : 80,
                      maxWidth: basketball ? 220 : 90,
                  },
              ];
    return items.filter((item) => item.text !== '');
};

export const estimateFontSize = (item: TextItem): number =>
    Math.min(item.size, item.maxWidth / (item.text.length * 0.56));
