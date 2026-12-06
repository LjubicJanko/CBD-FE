import dayjs, { Dayjs } from 'dayjs';

export const DATE_FORMAT = 'DD.MM.YYYY';
export const DATE_TIME_FORMAT = 'DD.MM.YYYY HH:mm';

type DateInput = string | number | Date | Dayjs | null | undefined;

const format = (value: DateInput, pattern: string, fallback: string) => {
    if (value === null || value === undefined) {
        return fallback;
    }
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed.format(pattern) : fallback;
};

export const formatDate = (value: DateInput, fallback = '') =>
    format(value, DATE_FORMAT, fallback);

export const formatDateTime = (value: DateInput, fallback = '') =>
    format(value, DATE_TIME_FORMAT, fallback);

export const API_DATE_FORMAT = 'YYYY-MM-DD';

/** Default expected completion date: two weeks from now, evaluated per call. */
export const defaultPlannedEndingDate = () => dayjs().add(2, 'week');
