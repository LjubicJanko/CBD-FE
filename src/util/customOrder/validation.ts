import * as Yup from 'yup';
import { SIZES } from '../../types/CustomOrder';
import { ContactInfoData } from '../../types/Order';
import { activeKits, Draft, MAX_ROWS, toLines, VARIANTS } from './draft';

export const STEPS = [
    'basics',
    'kits',
    'design',
    'players',
    'contact',
    'review',
] as const;

export type Step = (typeof STEPS)[number];

export type FieldErrors = Record<string, string>;

export const NAME_LIMIT = 20;
export const TEAM_NAME_LIMIT = 100;
export const BRIEF_LIMIT = 2000;
export const TEXT_LIMIT = 255;
export const MAX_QUANTITY = 500;

const requiredText = (requiredKey: string) =>
    Yup.string()
        .trim()
        .required(requiredKey)
        .max(TEXT_LIMIT, 'customOrder.error.tooLong');

const contactSchema: Yup.ObjectSchema<ContactInfoData> = Yup.object({
    fullName: requiredText('validation.required.fullName'),
    phoneNumber: Yup.string()
        .trim()
        .required('validation.required.phone')
        .matches(/^[0-9+\s-]{6,20}$/, 'validation.invalid.phone'),
    address: requiredText('validation.required.address'),
    city: requiredText('validation.required.city'),
    zipCode: Yup.string()
        .trim()
        .required('validation.required.zipCode')
        .matches(/^\d{4,6}$/, 'validation.invalid.zipCode'),
});

const CONTACT_ORDER: (keyof ContactInfoData)[] = [
    'fullName',
    'phoneNumber',
    'address',
    'city',
    'zipCode',
];

export const validateContact = (contact: ContactInfoData): FieldErrors => {
    const errors: FieldErrors = {};
    CONTACT_ORDER.forEach((field) => {
        try {
            contactSchema.validateSyncAt(field, contact);
        } catch (error) {
            errors[`contact.${field}`] = (error as Yup.ValidationError).message;
        }
    });
    return errors;
};

const validateBasics = (draft: Draft): FieldErrors => ({
    ...(!draft.sport && { sport: 'customOrder.error.sport' }),
    ...(!draft.itemType && { itemType: 'customOrder.error.itemType' }),
    ...(!draft.designType && { designType: 'customOrder.error.designType' }),
});

const validateKits = (draft: Draft): FieldErrors =>
    Object.fromEntries(
        VARIANTS.filter(
            (variant) =>
                (variant === 'HOME' || draft.away) &&
                !activeKits(draft).some((key) => key.startsWith(variant))
        ).map((variant) => [`roles.${variant}`, 'customOrder.error.roles'])
    );

export const validateTeamName = (draft: Draft): FieldErrors => {
    const name = draft.teamName.trim();
    if (!name) return { teamName: 'validation.required.teamName' };
    if (name.length > TEAM_NAME_LIMIT) {
        return { teamName: 'customOrder.error.tooLong' };
    }
    return {};
};

export const validateBrief = (draft: Draft): FieldErrors => {
    if (draft.designType !== 'CUSTOM') return {};
    if (!draft.brief.trim()) return { brief: 'customOrder.error.brief' };
    if (draft.brief.length > BRIEF_LIMIT) {
        return { brief: 'customOrder.error.tooLong' };
    }
    return {};
};

const validateDesign = (draft: Draft): FieldErrors => ({
    ...(draft.designType === 'TEMPLATE' &&
        Object.fromEntries(
            activeKits(draft)
                .filter((key) => !draft.templates[key])
                .map((key) => [`template.${key}`, 'customOrder.error.template'])
        )),
    ...validateBrief(draft),
    ...validateTeamName(draft),
});

export const validatePlayers = (draft: Draft): FieldErrors => {
    const errors: FieldErrors = {};
    activeKits(draft).forEach((key) => {
        const entries = draft.entries[key];
        if (!entries) return;
        if (entries.named) {
            entries.rows.forEach((row, i) => {
                if (row.name.trim().length > NAME_LIMIT) {
                    errors[`row.${key}.${i}.name`] =
                        'customOrder.error.tooLong';
                }
                if (row.number && !/^\d{1,2}$/.test(row.number)) {
                    errors[`row.${key}.${i}.number`] =
                        'customOrder.error.number';
                }
                if (!row.size) {
                    errors[`row.${key}.${i}.size`] = 'customOrder.error.size';
                }
            });
            if (entries.rows.length === 0 || entries.rows.length > MAX_ROWS) {
                errors[`lines.${key}`] = 'customOrder.error.lines';
            }
            return;
        }
        SIZES.forEach((size) => {
            const value = entries.quantities[size];
            if (
                value &&
                !(/^\d+$/.test(value) && Number(value) <= MAX_QUANTITY)
            ) {
                errors[`qty.${key}.${size}`] = 'customOrder.error.quantity';
            }
        });
        if (toLines(entries).length === 0) {
            errors[`lines.${key}`] = 'customOrder.error.lines';
        }
    });
    return errors;
};

export const validateStep = (step: Step, draft: Draft): FieldErrors => {
    switch (step) {
        case 'basics':
            return validateBasics(draft);
        case 'kits':
            return validateKits(draft);
        case 'design':
            return validateDesign(draft);
        case 'players':
            return validatePlayers(draft);
        case 'contact':
            return validateContact(draft.contact);
        case 'review':
            return {};
    }
};

export const firstInvalidStep = (
    draft: Draft
): { step: Step; errors: FieldErrors } | null => {
    for (const step of STEPS) {
        const errors = validateStep(step, draft);
        if (Object.keys(errors).length > 0) return { step, errors };
    }
    return null;
};
