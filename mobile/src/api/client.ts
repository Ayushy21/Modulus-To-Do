import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

import { API_BASE_URL, API_TIMEOUT_MS } from '../constants/config';
import { ApiErrorBody } from '../types';
import { authStorage } from './storage';

/**
 * The single Axios instance used by the whole app. No screen builds its own
 * request, so the base URL, the auth header and error translation all live in
 * exactly one place.
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Kept in memory so the common case costs no AsyncStorage read on every
 * request. It is seeded at startup by session restoration and updated on
 * login/logout, with the persisted copy as the fallback.
 */
let accessToken: string | null = null;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};

/** Callback the store registers so a 401 can drive a global logout. */
type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null): void => {
  onUnauthorized = handler;
};

// Request interceptor: attach `Authorization: Bearer <token>` to every call.
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = accessToken ?? (await authStorage.getToken());
  if (token) {
    accessToken = token;
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

/** Human-readable message for a failure, in a shape screens can show directly. */
export interface NormalisedApiError {
  message: string;
  status?: number;
  fieldErrors?: string[];
}

/**
 * Turns any Axios failure into one predictable object.
 *
 * Three cases matter to the user and are worded differently:
 *  - the request never left the device / the server is unreachable
 *  - the request timed out
 *  - the server answered with an error, in which case its own message is best
 */
export const normaliseApiError = (error: unknown): NormalisedApiError => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorBody>;

    if (axiosError.code === 'ECONNABORTED') {
      return { message: 'The request timed out. Please try again.' };
    }

    if (!axiosError.response) {
      return {
        message: 'Cannot reach the server. Check your connection and that the API is running.',
      };
    }

    const body = axiosError.response.data;
    return {
      message: body?.message || 'Something went wrong. Please try again.',
      status: axiosError.response.status,
      fieldErrors: body?.errors,
    };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }
  return { message: 'Something went wrong. Please try again.' };
};

/*
 * Response interceptor: global 401 handling.
 *
 * A 401 means the stored token is missing, expired or no longer matches a real
 * account. Rather than making every screen handle that, we clear the persisted
 * session once here and let the registered handler reset Redux — the navigator
 * then swaps to the auth stack on its own. The auth endpoints are excluded
 * because a failed login is a form error, not an expired session.
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status;
    const url = error.config?.url ?? '';
    const isLoginAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isLoginAttempt) {
      accessToken = null;
      await authStorage.clear();
      onUnauthorized?.();
    }

    return Promise.reject(error);
  },
);
