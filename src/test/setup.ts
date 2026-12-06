import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeEach } from 'vitest';
import en from '../../public/locales/en/translation.json';
import '../dayJsConfig';

dayjs.extend(customParseFormat);

// The app loads translations over HTTP at runtime; tests use the local English
// copy so assertions can use the real labels.
i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
    returnEmptyString: false,
});

// MUI date pickers render their desktop (typeable) variant only for a fine
// pointer; jsdom has no matchMedia at all.
window.matchMedia = (query: string) =>
    ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    }) as MediaQueryList;

beforeEach(() => {
    // CbdModal renders through a portal into #modal-root.
    const modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.appendChild(modalRoot);
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    localStorage.clear();
    window.history.replaceState(null, '', '/');
});
