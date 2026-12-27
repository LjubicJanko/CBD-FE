import { Draft, emptyDraft, withEntries } from './draft';
import { Step, STEPS } from './validation';

export type SavedDraft = {
    draft: Draft;
    step: Step;
    hadLogo: boolean;
    hadReference: boolean;
};

const storageKey = (tenantSlug: string) =>
    `custom-order-draft:v1:${tenantSlug}`;

export const loadDraft = (tenantSlug: string): SavedDraft | null => {
    try {
        const raw = sessionStorage.getItem(storageKey(tenantSlug));
        if (!raw) return null;
        const saved = JSON.parse(raw) as SavedDraft;
        if (!saved.draft?.roles || !STEPS.includes(saved.step)) return null;
        return {
            ...saved,
            draft: withEntries({ ...emptyDraft(), ...saved.draft }),
        };
    } catch {
        return null;
    }
};

export const saveDraft = (tenantSlug: string, saved: SavedDraft): void => {
    try {
        sessionStorage.setItem(storageKey(tenantSlug), JSON.stringify(saved));
    } catch (error) {
        console.error(error);
    }
};

export const clearDraft = (tenantSlug: string): void =>
    sessionStorage.removeItem(storageKey(tenantSlug));
