import { AxiosAdapter, AxiosError, InternalAxiosRequestConfig } from 'axios';
import client from '../api/client';
import privateClient from '../api/privateClient';

const offline: AxiosAdapter = async (config) => {
    throw new AxiosError(`Unmocked request: ${config.url}`, 'ERR_NETWORK');
};

export const blockNetwork = () => {
    client.defaults.adapter = offline;
    privateClient.defaults.adapter = offline;
};

export const refuseRequests = (status: number, message: string) => {
    privateClient.defaults.adapter = async (
        config: InternalAxiosRequestConfig
    ) => {
        throw new AxiosError('refused', 'ERR_BAD_REQUEST', config, null, {
            status,
            statusText: '',
            headers: {},
            config,
            data: { message },
        });
    };
};
