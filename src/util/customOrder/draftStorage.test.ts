import { beforeEach, describe, expect, it } from 'vitest';
import { buildDraft } from '../../test/customOrderFixtures';
import { loadDraft, saveDraft } from './draftStorage';

describe('Draft storage', () => {
    beforeEach(() => sessionStorage.clear());

    it('keeps the draft of one tenant away from another', () => {
        saveDraft('acme', {
            draft: buildDraft(),
            step: 'design',
            hadLogo: false,
            hadReference: false,
        });
        expect(loadDraft('other')).toBeNull();
        expect(loadDraft('acme')?.draft.teamName).toBe('Falcons');
    });

    it('ignores a draft stored under an unversioned key', () => {
        sessionStorage.setItem(
            'custom-order-draft:acme',
            JSON.stringify({ draft: buildDraft(), step: 'design' })
        );
        expect(loadDraft('acme')).toBeNull();
    });
});
