import { describe, expect, it, vi } from 'vitest';
import { paintSheet } from './paintSheet';
import { findTemplate } from './templates';

const recordingContext = () => {
    const offsets: [number, number][] = [];
    const drawn: [number, number][] = [];
    let offset: [number, number] = [0, 0];
    const context = {
        save: () => offsets.push(offset),
        restore: () => (offset = offsets.pop()!),
        translate: (x: number, y: number) => (offset = [x, y]),
        drawImage: () => drawn.push(offset),
        setTransform: () => {},
        beginPath: () => {},
        rect: () => {},
        clip: () => {},
        fill: () => {},
        fillRect: () => {},
        fillText: () => {},
        strokeText: () => {},
        measureText: () => ({ width: 10 }),
    };
    return {
        context: context as unknown as CanvasRenderingContext2D,
        drawn,
    };
};

describe('Logo position on the 3D texture', () => {
    it('is painted once, in the front region', () => {
        vi.stubGlobal('Path2D', class {});
        const { context, drawn } = recordingContext();
        paintSheet(
            context,
            1024,
            {
                sport: 'FOOTBALL',
                template: findTemplate('fb-classic-stripes')!,
            },
            { width: 8, height: 8 } as HTMLImageElement
        );
        vi.unstubAllGlobals();
        expect(drawn).toEqual([[0, 0]]);
    });
});
