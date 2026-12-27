export const MAX_FILE_BYTES = 1024 * 1024;

export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export type Resize = (file: File, maxSide: number) => Promise<File>;

export type PreparedImage =
    | { file: File }
    | { error: 'customOrder.file.wrongType' | 'customOrder.file.tooLarge' };

const SIDES = [1600, 1200, 800];

const resizeInBrowser: Resize = async (file, maxSide) => {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas
        .getContext('2d')
        ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, file.type, 0.85)
    );
    if (!blob) throw new Error('The image could not be resized');
    return new File([blob], file.name, { type: blob.type });
};

export const prepareImage = async (
    file: File,
    resize: Resize = resizeInBrowser
): Promise<PreparedImage> => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
        return { error: 'customOrder.file.wrongType' };
    }
    if (file.size <= MAX_FILE_BYTES) return { file };
    for (const side of SIDES) {
        try {
            const smaller = await resize(file, side);
            if (smaller.size <= MAX_FILE_BYTES) return { file: smaller };
        } catch (error) {
            console.error(error);
            break;
        }
    }
    return { error: 'customOrder.file.tooLarge' };
};
