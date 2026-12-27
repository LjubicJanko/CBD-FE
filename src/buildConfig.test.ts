import { describe, expect, it } from 'vitest';
import manifestHandler from '../api/manifest/[slug]';
import viteConfig from '../vite.config.ts?raw';
import { DEFAULT_COLORS } from './styles/theme';

const sources = import.meta.glob<string>(
    ['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}'],
    { query: '?raw', import: 'default', eager: true }
);

describe('PWA manifest colors', () => {
    it.each(['background_color', 'theme_color'])(
        'vite.config.ts declares %s as the default background',
        (key) => {
            expect(viteConfig).toContain(
                `${key}: '${DEFAULT_COLORS.background}'`
            );
        }
    );

    it('the tenant manifest falls back to the default background', async () => {
        const response = await manifestHandler(
            new Request('http://localhost/api/manifest/')
        );
        expect(await response.json()).toMatchObject({
            background_color: DEFAULT_COLORS.background,
            theme_color: DEFAULT_COLORS.background,
        });
    });
});

describe('Precache', () => {
    it('leaves out the chunk of every module that imports three', () => {
        const chunks = Object.entries(sources)
            .filter(([, source]) => /from 'three(\/[^']*)?'/.test(source))
            .map(([path]) => path.replace(/^.*\/|\.tsx?$/g, ''));

        expect(chunks).not.toHaveLength(0);
        chunks.forEach((chunk) =>
            expect(viteConfig).toContain(`'**/${chunk}-*.js'`)
        );
    });
});
