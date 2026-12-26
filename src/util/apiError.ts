import axios from 'axios';

export const isRefusalShownByApiClient = (error: unknown): boolean =>
    axios.isAxiosError(error) &&
    (error.response?.status === 403 || error.response?.status === 410) &&
    !!error.response.data?.message;
