import { ApiEnvelope, AuthPayload, User } from '../types';
import { apiClient } from './client';

export interface RegisterRequest {
  name?: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** Thin, typed wrappers around the auth endpoints. No UI logic lives here. */
export const authApi = {
  async register(payload: RegisterRequest): Promise<AuthPayload> {
    const { data } = await apiClient.post<ApiEnvelope<AuthPayload>>('/auth/register', payload);
    return data.data;
  },

  async login(payload: LoginRequest): Promise<AuthPayload> {
    const { data } = await apiClient.post<ApiEnvelope<AuthPayload>>('/auth/login', payload);
    return data.data;
  },

  /** Validates a stored token and returns the fresh profile behind it. */
  async me(): Promise<User> {
    const { data } = await apiClient.get<ApiEnvelope<User>>('/auth/me');
    return data.data;
  },
};
