import { ContactInfoData } from './Order';

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;

export type Size = (typeof SIZES)[number];
export type Sport = 'FOOTBALL' | 'BASKETBALL';
export type ItemType = 'JERSEY' | 'FULL_KIT';
export type DesignType = 'TEMPLATE' | 'CUSTOM';
export type Variant = 'HOME' | 'AWAY';
export type KitRole = 'PLAYER' | 'GOALKEEPER';
export type FileKind = 'LOGO' | 'REFERENCE';

export type CustomLine = {
    size: Size;
    quantity: number;
    playerName?: string | null;
    number?: string | null;
};

export type CustomDesign = {
    variant: Variant;
    kitRole: KitRole;
    templateKey?: string | null;
    templateName?: string | null;
    lines: CustomLine[];
};

export type CustomOrder = {
    sport: Sport;
    itemType: ItemType;
    designType: DesignType;
    designBrief: string | null;
    printTeamName: boolean;
    designs: CustomDesign[];
    hasLogo: boolean;
    hasReference: boolean;
};

export type CustomOrderRequest = {
    name: string;
    sport: Sport;
    itemType: ItemType;
    designType: DesignType;
    designBrief?: string;
    printTeamName: boolean;
    designs: CustomDesign[];
    contactInfo: ContactInfoData;
};

export type CustomOrderEdit = {
    name: string;
    printTeamName: boolean;
    designBrief?: string;
    contactInfo: ContactInfoData;
    designs: Pick<CustomDesign, 'variant' | 'kitRole' | 'lines'>[];
};
