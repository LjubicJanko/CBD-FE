import { Banner } from '../types/Banner';

export const BANNER_TITLE_MAX = 255;
export const BANNER_TEXT_MAX = 1000;

export const isEnglishLanguage = (language: string | undefined): boolean =>
    !!language && language.toLowerCase().startsWith('en');

/** Blank or whitespace-only input becomes null, otherwise the trimmed value. */
export const toNullableTrimmed = (value: string | null | undefined) =>
    value?.trim() || null;

/** Picks the title and text to show, each field falling back to Serbian independently. */
export const getLocalizedBanner = (
    banner: Pick<Banner, 'title' | 'text' | 'titleEn' | 'textEn'>,
    language: string | undefined
): { title: string; text: string } => {
    if (!isEnglishLanguage(language)) {
        return { title: banner.title, text: banner.text };
    }
    return {
        title: banner.titleEn?.trim() ? banner.titleEn : banner.title,
        text: banner.textEn?.trim() ? banner.textEn : banner.text,
    };
};
