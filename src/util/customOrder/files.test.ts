import { describe, expect, it, vi } from 'vitest';
import { MAX_FILE_BYTES, prepareImage } from './files';

const image = (bytes: number, type = 'image/png') =>
    new File([new Uint8Array(bytes)], 'logo', { type });

describe('Large image is downscaled', () => {
    it('keeps a small image as it is', async () => {
        const file = image(10);
        const resize = vi.fn();
        expect(await prepareImage(file, resize)).toEqual({ file });
        expect(resize).not.toHaveBeenCalled();
    });

    it('downscales a larger image before sending', async () => {
        const smaller = image(100);
        const resize = vi.fn().mockResolvedValue(smaller);
        expect(await prepareImage(image(MAX_FILE_BYTES + 1), resize)).toEqual({
            file: smaller,
        });
    });

    it('rejects it only if it is still over 1 MB', async () => {
        const resize = vi.fn().mockResolvedValue(image(MAX_FILE_BYTES + 1));
        expect(await prepareImage(image(MAX_FILE_BYTES + 1), resize)).toEqual({
            error: 'customOrder.file.tooLarge',
        });
    });
});

describe('Wrong file type', () => {
    it.each(['image/svg+xml', 'application/pdf', 'image/gif'])(
        'rejects %s on selection',
        async (type) => {
            expect(await prepareImage(image(10, type))).toEqual({
                error: 'customOrder.file.wrongType',
            });
        }
    );
});

describe('The size limit', () => {
    it('is 1 MB', () => {
        expect(MAX_FILE_BYTES).toBe(1048576);
    });

    it('keeps a file of exactly 1048576 bytes unchanged', async () => {
        const file = image(1048576);
        const resize = vi.fn();
        expect(await prepareImage(file, resize)).toEqual({ file });
        expect(resize).not.toHaveBeenCalled();
    });

    it('tries a smaller size when the first downscale is still too large', async () => {
        const smaller = image(100);
        const resize = vi
            .fn()
            .mockResolvedValueOnce(image(1048577))
            .mockResolvedValueOnce(smaller);
        expect(await prepareImage(image(1048577), resize)).toEqual({
            file: smaller,
        });
    });
});
