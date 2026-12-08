import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { Token } from './utils';
import { ApiRoute, HttpCode } from './const';
import type { ApiError } from './types/api';

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
const REQUEST_TIMEOUT = 10000;

export const createAPI = (onUnauthorized: () => void): AxiosInstance => {
  const api = axios.create({ baseURL: BACKEND_URL, timeout: REQUEST_TIMEOUT });

  api.interceptors.request.use((config: AxiosRequestConfig) => {
    const token = Token.get();
    const isPublicAuth = config.method === 'post' && [ApiRoute.Login, ApiRoute.Register].includes(config.url as ApiRoute);
    if (token && !isPublicAuth) {
      config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
    }
    return config;
  });

  api.interceptors.response.use((response) => response, (error: AxiosError<ApiError>) => {
    const isAuthCheck = error.config?.url === ApiRoute.Login && error.config?.method === 'get';
    const authorization = error.config?.headers?.Authorization;
    if (error.response?.status === HttpCode.NoAuth && authorization && authorization === `Bearer ${Token.get()}`) {
      Token.drop();
      onUnauthorized();
    }
    if (!(error.response?.status === HttpCode.NoAuth && isAuthCheck)) {
      const details = error.response?.data.details;
      const message = details?.length
        ? details.map((field) => `${field.property}: ${field.messages.join(' ')}`).join('\n')
        : error.response?.data.error || error.message;
      toast.dismiss();
      toast.warn(message);
    }
    return Promise.reject(error);
  });

  return api;
};
