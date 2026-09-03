import { Platform } from 'react-native';

/**
 * Single source of truth for the API base URL.
 *
 * The Android emulator runs behind its own NAT: `localhost` inside the emulator
 * is the emulator itself, not the developer's machine. `10.0.2.2` is the alias
 * the emulator provides for the host loopback interface, which is why the
 * default differs per platform.
 *
 * To point the app at a physical device, a LAN address or a deployed server,
 * change API_BASE_URL_OVERRIDE below — nothing else in the app knows the URL.
 */
const API_BASE_URL_OVERRIDE: string | null = 'http://192.168.1.106:3000/api';

const DEFAULT_PORT = 3000;

const defaultHost = Platform.select({
  android: '10.0.2.2',
  ios: 'localhost',
  default: 'localhost',
});

export const API_BASE_URL = API_BASE_URL_OVERRIDE ?? `http://${defaultHost}:${DEFAULT_PORT}/api`;

/** Requests are abandoned after this long so the UI never hangs forever. */
export const API_TIMEOUT_MS = 15000;

/** AsyncStorage keys. Namespaced to avoid collisions with any other library. */
export const STORAGE_KEYS = {
  token: '@todo_app/access_token',
  user: '@todo_app/user',
} as const;

/** Offered in the category picker; the user can also type a custom one. */
export const DEFAULT_CATEGORIES = [
  'Work',
  'Personal',
  'Study',
  'Health',
  'Shopping',
  'Other',
] as const;
