import { TFunction } from 'i18next';
import {
    CustomDesign,
    CustomLine,
    CustomOrder,
    DesignType,
    ItemType,
    KitRole,
    SIZES,
    Size,
    Sport,
    Variant,
} from '../../types/CustomOrder';
import { ContactInfoData } from '../../types/Order';

export const MAX_ROWS = 100;

export type KitKey = `${Variant}_${KitRole}`;

export const VARIANTS: Variant[] = ['HOME', 'AWAY'];
const KIT_ROLES: KitRole[] = ['PLAYER', 'GOALKEEPER'];

export type PlayerRow = {
    id: string;
    name: string;
    number: string;
    size: Size | '';
};

export type RoleEntries = {
    named: boolean;
    rows: PlayerRow[];
    quantities: Partial<Record<Size, string>>;
};

export type Draft = {
    sport: Sport | null;
    itemType: ItemType | null;
    designType: DesignType | null;
    away: boolean;
    roles: Record<Variant, KitRole[]>;
    templates: Partial<Record<KitKey, string>>;
    entries: Partial<Record<KitKey, RoleEntries>>;
    brief: string;
    teamName: string;
    printTeamName: boolean;
    contact: ContactInfoData;
};

export const kitKey = (variant: Variant, role: KitRole): KitKey =>
    `${variant}_${role}`;

export const parseKitKey = (key: KitKey) => {
    const [variant, kitRole] = key.split('_') as [Variant, KitRole];
    return { variant, kitRole };
};

export const kitTitle = (
    t: TFunction,
    { variant, kitRole }: Pick<CustomDesign, 'variant' | 'kitRole'>
) =>
    `${t(`customOrder.variant.${variant}`)} · ${t(
        `customOrder.role.${kitRole}`
    )}`;

export const rolesFor = (sport: Sport | null): KitRole[] =>
    sport === 'BASKETBALL' ? ['PLAYER'] : KIT_ROLES;

export const newRow = (size: Size | '' = ''): PlayerRow => ({
    id: Math.random().toString(36).slice(2),
    name: '',
    number: '',
    size,
});

export const emptyEntries = (): RoleEntries => ({
    named: true,
    rows: [newRow()],
    quantities: {},
});

export const activeKits = (draft: Draft): KitKey[] =>
    VARIANTS.filter((variant) => variant === 'HOME' || draft.away).flatMap(
        (variant) =>
            rolesFor(draft.sport)
                .filter((role) => draft.roles[variant].includes(role))
                .map((role) => kitKey(variant, role))
    );

export const withEntries = (draft: Draft): Draft => {
    const missing = activeKits(draft).filter((key) => !draft.entries[key]);
    if (missing.length === 0) return draft;
    const entries = { ...draft.entries };
    missing.forEach((key) => {
        entries[key] = emptyEntries();
    });
    return { ...draft, entries };
};

export const emptyDraft = (): Draft =>
    withEntries({
        sport: null,
        itemType: null,
        designType: null,
        away: false,
        roles: { HOME: ['PLAYER'], AWAY: ['PLAYER'] },
        templates: {},
        entries: {},
        brief: '',
        teamName: '',
        printTeamName: false,
        contact: {
            fullName: '',
            phoneNumber: '',
            address: '',
            city: '',
            zipCode: '',
        },
    });

export const hasContent = (entries: RoleEntries | undefined): boolean => {
    if (!entries) return false;
    if (!entries.named) {
        return Object.values(entries.quantities).some(Boolean);
    }
    return (
        entries.rows.length > 1 ||
        entries.rows.some((row) => row.name || row.number || row.size)
    );
};

export const toLines = (entries: RoleEntries | undefined): CustomLine[] => {
    if (!entries) return [];
    if (!entries.named) {
        return SIZES.flatMap((size) => {
            const quantity = Number(entries.quantities[size] ?? 0);
            return quantity > 0 ? [{ size, quantity }] : [];
        });
    }
    return entries.rows.flatMap((row) => {
        if (!row.size) return [];
        const line: CustomLine = { size: row.size, quantity: 1 };
        if (row.name.trim()) line.playerName = row.name.trim();
        if (row.number) line.number = row.number;
        return [line];
    });
};

export const countPieces = (lines: CustomLine[]): number =>
    lines.reduce((sum, line) => sum + line.quantity, 0);

const keepOnly = <T>(
    record: Partial<Record<KitKey, T>>,
    keys: KitKey[]
): Partial<Record<KitKey, T>> =>
    Object.fromEntries(
        Object.entries(record).filter(([key]) => keys.includes(key as KitKey))
    );

const pruneInactiveKits = (draft: Draft): Draft => {
    const keys = activeKits(draft);
    return withEntries({
        ...draft,
        templates: keepOnly(draft.templates, keys),
        entries: keepOnly(draft.entries, keys),
    });
};

export const changeSport = (draft: Draft, sport: Sport): Draft => {
    if (draft.sport === sport) return draft;
    const allowed = rolesFor(sport);
    const roles = (variant: Variant): KitRole[] => {
        const kept = draft.roles[variant].filter((role) =>
            allowed.includes(role)
        );
        return kept.length > 0 ? kept : ['PLAYER'];
    };
    return pruneInactiveKits({
        ...draft,
        sport,
        roles: { HOME: roles('HOME'), AWAY: roles('AWAY') },
        templates: draft.sport ? {} : draft.templates,
    });
};

export const changeDesignType = (
    draft: Draft,
    designType: DesignType
): Draft => {
    if (draft.designType === designType) return draft;
    return {
        ...draft,
        designType,
        templates: designType === 'CUSTOM' ? {} : draft.templates,
        brief: designType === 'TEMPLATE' ? '' : draft.brief,
    };
};

export const setAway = (draft: Draft, away: boolean): Draft =>
    pruneInactiveKits({ ...draft, away });

export const toggleRole = (
    draft: Draft,
    variant: Variant,
    role: KitRole,
    selected: boolean
): Draft => {
    const roles = KIT_ROLES.filter((candidate) =>
        candidate === role ? selected : draft.roles[variant].includes(candidate)
    );
    return pruneInactiveKits({
        ...draft,
        roles: { ...draft.roles, [variant]: roles },
    });
};

export const discardsEntries = (previous: Draft, next: Draft): boolean =>
    Object.entries(previous.templates).some(
        ([key, template]) => next.templates[key as KitKey] !== template
    ) ||
    Object.entries(previous.entries).some(
        ([key, entries]) => !next.entries[key as KitKey] && hasContent(entries)
    ) ||
    (previous.brief.trim() !== '' && next.brief === '');

const quantitiesBySize = (
    lines: CustomLine[]
): Partial<Record<Size, string>> => {
    const quantities: Partial<Record<Size, string>> = {};
    lines.forEach(({ size, quantity }) => {
        quantities[size] = String(Number(quantities[size] ?? 0) + quantity);
    });
    return quantities;
};

export const setNamed = (
    entries: RoleEntries,
    named: boolean
): { entries: RoleEntries; discards: boolean } => {
    if (named === entries.named) return { entries, discards: false };
    if (!named) {
        return {
            entries: {
                named,
                rows: [newRow()],
                quantities: quantitiesBySize(toLines(entries)),
            },
            discards: entries.rows.some((row) => row.name || row.number),
        };
    }
    const sizes = toLines(entries).flatMap(({ size, quantity }) =>
        Array.from({ length: quantity }, () => size)
    );
    const rows = sizes.slice(0, MAX_ROWS).map((size) => newRow(size));
    return {
        entries: {
            named,
            rows: rows.length > 0 ? rows : [newRow()],
            quantities: {},
        },
        discards: sizes.length > MAX_ROWS,
    };
};

export const canCopyFromHome = (draft: Draft, key: KitKey): boolean => {
    const { variant, kitRole } = parseKitKey(key);
    const home = kitKey('HOME', kitRole);
    return (
        variant === 'AWAY' &&
        activeKits(draft).includes(home) &&
        toLines(draft.entries[home]).length > 0
    );
};

export const copyFromHome = (draft: Draft, key: KitKey): RoleEntries => {
    const source =
        draft.entries[kitKey('HOME', parseKitKey(key).kitRole)] ??
        emptyEntries();
    return {
        named: source.named,
        rows: source.rows.map((row) => ({ ...row, id: newRow().id })),
        quantities: { ...source.quantities },
    };
};

export const repeatedNumbers = (draft: Draft, variant: Variant): string[] => {
    const numbers = activeKits(draft)
        .filter((key) => parseKitKey(key).variant === variant)
        .flatMap((key) => toLines(draft.entries[key]))
        .flatMap((line) => (line.number ? [line.number] : []));
    return [
        ...new Set(
            numbers.filter((number, i) => numbers.indexOf(number) !== i)
        ),
    ];
};

const toEntries = (lines: CustomLine[]): RoleEntries => {
    const named = lines.some((line) => line.playerName || line.number);
    if (!named) {
        return {
            named,
            rows: [newRow()],
            quantities: quantitiesBySize(lines),
        };
    }
    return {
        named,
        rows: lines.flatMap((line) =>
            Array.from({ length: line.quantity }, () => ({
                ...newRow(line.size),
                name: line.playerName ?? '',
                number: line.number ?? '',
            }))
        ),
        quantities: {},
    };
};

export const draftFromOrder = (
    order: CustomOrder,
    name: string,
    contact: ContactInfoData | undefined
): Draft => {
    const base = emptyDraft();
    const rolesOf = (variant: Variant) =>
        order.designs
            .filter((design) => design.variant === variant)
            .map((design) => design.kitRole);
    return {
        ...base,
        sport: order.sport,
        itemType: order.itemType,
        designType: order.designType,
        away: rolesOf('AWAY').length > 0,
        roles: { HOME: rolesOf('HOME'), AWAY: rolesOf('AWAY') },
        templates: Object.fromEntries(
            order.designs.map((design) => [
                kitKey(design.variant, design.kitRole),
                design.templateKey ?? '',
            ])
        ),
        entries: Object.fromEntries(
            order.designs.map((design) => [
                kitKey(design.variant, design.kitRole),
                toEntries(design.lines),
            ])
        ),
        brief: order.designBrief ?? '',
        teamName: name,
        printTeamName: order.printTeamName,
        contact: { ...base.contact, ...contact },
    };
};

export const designsOf = (draft: Draft): CustomDesign[] =>
    activeKits(draft).map((key) => ({
        ...parseKitKey(key),
        lines: toLines(draft.entries[key]),
    }));
