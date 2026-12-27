import {
    CustomOrder,
    CustomOrderEdit,
    CustomOrderRequest,
} from '../../types/CustomOrder';
import { ContactInfoData } from '../../types/Order';
import { designsOf, Draft, kitKey } from './draft';

export type CustomOrderFiles = {
    logo?: File | null;
    reference?: File | null;
};

const trimmedContact = (contact: ContactInfoData): ContactInfoData => ({
    fullName: contact.fullName.trim(),
    phoneNumber: contact.phoneNumber.trim(),
    address: contact.address.trim(),
    city: contact.city.trim(),
    zipCode: contact.zipCode.trim(),
});

export const buildCreateRequest = (
    draft: Draft,
    templateName: (templateKey: string) => string
): CustomOrderRequest => {
    const { sport, itemType, designType } = draft;
    if (!sport || !itemType || !designType) {
        throw new Error('The order is incomplete');
    }
    return {
        name: draft.teamName.trim(),
        sport,
        itemType,
        designType,
        ...(designType === 'CUSTOM' && { designBrief: draft.brief.trim() }),
        printTeamName: draft.printTeamName,
        designs: designsOf(draft).map((design) => {
            const key = draft.templates[
                kitKey(design.variant, design.kitRole)
            ] as string;
            return designType === 'TEMPLATE'
                ? {
                      ...design,
                      templateKey: key,
                      templateName: templateName(key),
                  }
                : design;
        }),
        contactInfo: trimmedContact(draft.contact),
    };
};

export const buildFormData = (
    request: CustomOrderRequest,
    { logo, reference }: CustomOrderFiles
): FormData => {
    const form = new FormData();
    form.append(
        'order',
        new Blob([JSON.stringify(request)], { type: 'application/json' })
    );
    if (logo) form.append('logo', logo);
    if (reference && request.designType === 'CUSTOM') {
        form.append('reference', reference);
    }
    return form;
};

export const buildEditRequest = (draft: Draft): CustomOrderEdit => ({
    name: draft.teamName.trim(),
    printTeamName: draft.printTeamName,
    ...(draft.designType === 'CUSTOM' && { designBrief: draft.brief.trim() }),
    contactInfo: trimmedContact(draft.contact),
    designs: designsOf(draft),
});

export const orderFromDraft = (
    draft: Draft,
    files: CustomOrderFiles,
    templateName: (templateKey: string) => string
): CustomOrder => {
    const request = buildCreateRequest(draft, templateName);
    return {
        ...request,
        designBrief: request.designBrief ?? null,
        hasLogo: Boolean(files.logo),
        hasReference:
            request.designType === 'CUSTOM' && Boolean(files.reference),
    };
};
