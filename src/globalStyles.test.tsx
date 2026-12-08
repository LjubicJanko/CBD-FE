import { ThemeProvider } from 'styled-components';
import { describe, expect, it } from 'vitest';
import { GlobalStyle } from './globalStyles';
import theme from './styles/theme';
import { declarationsFor, serverRenderedCss } from './test/styleRules';
import { CONTENT_MAX_WIDTH } from './util/layout';

const globalCss = () =>
    serverRenderedCss(
        <ThemeProvider theme={theme}>
            <GlobalStyle />
        </ThemeProvider>
    );

describe('Dashboard max content width: page content', () => {
    it('CONTENT_MAX_WIDTH is 1920px', () => {
        expect(CONTENT_MAX_WIDTH).toBe(1920);
    });

    it('Main content is capped at CONTENT_MAX_WIDTH and centered on every page', () => {
        const css = globalCss();

        const main = declarationsFor('#root main', null, css);
        expect(main['max-width']).toBe(`${CONTENT_MAX_WIDTH}px`);
        expect(main.width).toBe('100%');
        expect(main['margin-left']).toBe('auto');
        expect(main['margin-right']).toBe('auto');
        expect(css).not.toContain('1440px');
    });

    it('html and body are not width-capped', () => {
        const css = globalCss();

        for (const element of ['html', 'body']) {
            const declarations = declarationsFor(element, null, css);
            expect(declarations).toHaveProperty('margin', '0');
            expect(declarations).not.toHaveProperty('max-width');
            expect(declarations).not.toHaveProperty('margin-left');
            expect(declarations).not.toHaveProperty('margin-right');
        }
    });
});
