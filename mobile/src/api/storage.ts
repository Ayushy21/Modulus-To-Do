import AsyncStorage from '@react-native-async-storage/async-storage';

import { STORAGE_KEYS } from '../constants/config';
import { User } from '../types';

/**
 * The only module that touches AsyncStorage for authentication.
 *
 * Note what is *not* stored: the user's password. Only the signed JWT and a
 * small cached copy of the profile are persisted, so a device dump never
 * exposes credentials.
 *
 * Every read is defensive — a corrupted or partially written value must not
 * crash the splash screen, it should just mean "not logged in".
 */
export const authStorage = {
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.token);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.token, token);
    } catch {
      // A failed write only costs the user a re-login next launch.
    }
  },

  async getUser(): Promise<User | null> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.user);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } catch {
      // Non-fatal: the profile is re-fetched from /auth/me on the next launch.
    }
  },

  /** Wipes the session. Called on logout and whenever the API reports a 401. */
  async clear(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user]);
    } catch {
      // Ignore — the in-memory Redux state is cleared regardless.
    }
  },
};
