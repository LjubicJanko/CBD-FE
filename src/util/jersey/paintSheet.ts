import { Sport } from '../../types/CustomOrder';
import {
    FONT_FAMILY,
    JerseyText,
    layoutText,
    PANEL_HEIGHT,
    PANEL_WIDTH,
    Side,
    TextItem,
} from './layout';
import { JerseyTemplate, Shape } from './templates';

export type JerseyLook = JerseyText & {
    sport: Sport;
    template: JerseyTemplate;
};

const SHEET_UNITS = 1000;

const SLEEVE = { width: 380, height: 220, y: 720 };
const COLLAR = { y: 943, width: 500, height: 57 };

const fillShapes = (context: CanvasRenderingContext2D, shapes: Shape[]) => {
    shapes.forEach(({ d, fill }) => {
        context.fillStyle = fill;
        context.fill(new Path2D(d));
    });
};

const inRegion = (
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    paint: () => void
) => {
    context.save();
    context.translate(x, y);
    context.beginPath();
    context.rect(0, 0, width, height);
    context.clip();
    paint();
    context.restore();
};

const drawText = (
    context: CanvasRenderingContext2D,
    item: TextItem,
    template: JerseyTemplate
) => {
    context.font = `700 ${item.size}px ${FONT_FAMILY}`;
    const width = context.measureText(item.text).width;
    const size = item.size * Math.min(1, item.maxWidth / width);
    context.font = `700 ${size}px ${FONT_FAMILY}`;
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.lineJoin = 'round';
    context.lineWidth = size * 0.09;
    context.strokeStyle = template.inkOutline;
    context.strokeText(item.text, item.x, item.y);
    context.fillStyle = template.ink;
    context.fillText(item.text, item.x, item.y);
};

export const paintSheet = (
    context: CanvasRenderingContext2D,
    pixels: number,
    look: JerseyLook,
    logo: HTMLImageElement | null
): void => {
    const { template, sport } = look;
    const scale = pixels / SHEET_UNITS;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = template.base;
    context.fillRect(0, 0, SHEET_UNITS, SHEET_UNITS);

    (['front', 'back'] as Side[]).forEach((side, i) => {
        inRegion(context, i * PANEL_WIDTH, 0, PANEL_WIDTH, PANEL_HEIGHT, () => {
            fillShapes(context, template[side]);
            layoutText(sport, side, look).forEach((item) =>
                drawText(context, item, template)
            );
            if (side === 'front' && logo) {
                const { x, y, size } = template.logo;
                const fit = size / Math.max(logo.width, logo.height);
                const width = logo.width * fit;
                const height = logo.height * fit;
                context.drawImage(
                    logo,
                    x - width / 2,
                    y - height / 2,
                    width,
                    height
                );
            }
        });
    });

    template.sleeves.forEach((shapes, i) => {
        inRegion(
            context,
            i * SLEEVE.width,
            SLEEVE.y,
            SLEEVE.width,
            SLEEVE.height,
            () => fillShapes(context, shapes)
        );
    });

    context.fillStyle = template.trim;
    context.fillRect(0, COLLAR.y, COLLAR.width, COLLAR.height);
};
