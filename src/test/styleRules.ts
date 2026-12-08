import { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { ServerStyleSheet } from 'styled-components';
import { mMin, sMax, xxsMax } from '../util/breakpoints';

/** Media queries as styled-components writes them into the page. */
export const MEDIA = {
    desktop: `(min-width:${mMin}px)`,
    tablet: `(max-width:${sMax}px)`,
    mobile: `(max-width:${xxsMax}px)`,
};

type StyleRule = {
    media: string | null;
    selectors: string[];
    declarations: Record<string, string>;
};

const normalize = (text: string) => text.replace(/\s+/g, '');

const parseDeclarations = (body: string) =>
    Object.fromEntries(
        body
            .split(';')
            .map((declaration) => declaration.trim())
            .filter((declaration) => declaration.includes(':'))
            .map((declaration) => {
                const colon = declaration.indexOf(':');
                return [
                    declaration.slice(0, colon).trim(),
                    declaration.slice(colon + 1).trim(),
                ];
            })
    );

const parseRules = (css: string, media: string | null): StyleRule[] => {
    const rules: StyleRule[] = [];
    let index = 0;
    while (index < css.length) {
        const open = css.indexOf('{', index);
        if (open === -1) break;
        let depth = 1;
        let close = open + 1;
        while (close < css.length && depth > 0) {
            if (css[close] === '{') depth++;
            if (css[close] === '}') depth--;
            close++;
        }
        const prelude = css.slice(index, open).trim();
        const body = css.slice(open + 1, close - 1);
        if (prelude.startsWith('@media')) {
            rules.push(
                ...parseRules(body, normalize(prelude.slice('@media'.length)))
            );
        } else {
            rules.push({
                media,
                selectors: prelude
                    .split(',')
                    .map((selector) => selector.trim()),
                declarations: parseDeclarations(body),
            });
        }
        index = close;
    }
    return rules;
};

/** The CSS styled-components has injected into the document. */
const documentCss = () =>
    Array.from(document.querySelectorAll('style'))
        .map((style) => style.textContent ?? '')
        .join('\n');

/**
 * The CSS `ui` produces when rendered on the server. Global styles
 * (`createGlobalStyle`) are only injected this way under jsdom.
 */
export const serverRenderedCss = (ui: ReactElement) => {
    const sheet = new ServerStyleSheet();
    try {
        renderToString(sheet.collectStyles(ui));
        return sheet
            .getStyleTags()
            .replace(/<\/?style[^>]*>/g, '')
            .replace(/\/\*!sc\*\//g, '');
    } finally {
        sheet.seal();
    }
};

/**
 * The declarations of every injected rule (outside media queries, or inside
 * `media`) whose selector matches `matches`, merged in source order.
 */
const declarationsWhere = (
    matches: (selector: string) => boolean,
    media: string | null,
    css: string
) =>
    parseRules(css, null)
        .filter((rule) => rule.media === media && rule.selectors.some(matches))
        .reduce<Record<string, string>>(
            (all, rule) => ({ ...all, ...rule.declarations }),
            {}
        );

/**
 * Declarations of rules whose selector ends with `selectorEnd`, read from the
 * document's styles unless `css` is given.
 */
export const declarationsFor = (
    selectorEnd: string,
    media: string | null = null,
    css: string = documentCss()
) =>
    declarationsWhere((selector) => selector.endsWith(selectorEnd), media, css);

/** Declarations of the rules that target a styled element's own class. */
export const declarationsOfElement = (
    element: Element,
    media: string | null = null
) =>
    declarationsWhere(
        (selector) =>
            Array.from(element.classList).some(
                (className) => selector === `.${className}`
            ),
        media,
        documentCss()
    );
