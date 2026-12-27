import { Draft, KitKey } from '../customOrder/draft';
import { JerseyLook } from './paintSheet';
import { findTemplate, neutralTemplate } from './templates';

export const previewLook = (
    draft: Draft,
    kit: KitKey,
    rowIndex: number
): JerseyLook => {
    const sport = draft.sport ?? 'FOOTBALL';
    const entries = draft.entries[kit];
    const row = entries?.named
        ? (entries.rows[rowIndex] ?? entries.rows[0])
        : undefined;
    return {
        sport,
        template:
            (draft.designType === 'TEMPLATE'
                ? findTemplate(draft.templates[kit])
                : undefined) ?? neutralTemplate(sport),
        teamName: draft.printTeamName ? draft.teamName.trim() : '',
        playerName: row?.name.trim() ?? '',
        number: row?.number ?? '',
    };
};
