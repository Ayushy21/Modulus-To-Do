import { PayloadAction, createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { LoginRequest, RegisterRequest, authApi } from '../../api/authApi';
import { normaliseApiError, setAccessToken } from '../../api/client';
import { authStorage } from '../../api/storage';
import { User } from '../../types';

export interface AuthState {
  user: User | null;
  token: string | null;
  /** True while a login/register/restore request is in flight. */
  loading: boolean;
  /** False until session restoration has finished — the splash screen waits on this. */
  initialized: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  loading: false,
  initialized: false,
  error: null,
};

/**
 * Runs once at app start.
 *
 * Reads the stored token, then asks `/auth/me` whether it is still good. A
 * network failure is treated differently from a rejected token: if the server
 * simply cannot be reached we keep the cached session rather than logging the
 * user out over a flaky connection. A genuine 401 clears everything — the
 * Axios interceptor has already wiped storage by the time we get here.
 */
export const restoreSession = createAsyncThunk<
  { user: User; token: string } | null,
  void,
  { rejectValue: string }
>('auth/restoreSession', async (_, { rejectWithValue }) => {
  const token = await authStorage.getToken();
  if (!token) {
    return null;
  }

  setAccessToken(token);

  try {
    const user = await authApi.me();
    await authStorage.setUser(user);
    return { user, token };
  } catch (error) {
    const normalised = normaliseApiError(error);

    if (normalised.status === 401) {
      setAccessToken(null);
      await authStorage.clear();
      return null;
    }

    const cachedUser = await authStorage.getUser();
    if (cachedUser) {
      return { user: cachedUser, token };
    }
    return rejectWithValue(normalised.message);
  }
});

export const login = createAsyncThunk<
  { user: User; token: string },
  LoginRequest,
  { rejectValue: string }
>('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const result = await authApi.login(payload);
    setAccessToken(result.accessToken);
    await authStorage.setToken(result.accessToken);
    await authStorage.setUser(result.user);
    return { user: result.user, token: result.accessToken };
  } catch (error) {
    return rejectWithValue(normaliseApiError(error).message);
  }
});

export const register = createAsyncThunk<
  { user: User; token: string },
  RegisterRequest,
  { rejectValue: string }
>('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const result = await authApi.register(payload);
    setAccessToken(result.accessToken);
    await authStorage.setToken(result.accessToken);
    await authStorage.setUser(result.user);
    return { user: result.user, token: result.accessToken };
  } catch (error) {
    return rejectWithValue(normaliseApiError(error).message);
  }
});

export const fetchProfile = createAsyncThunk<User, void, { rejectValue: string }>(
  'auth/fetchProfile',
  async (_, { rejectWithValue }) => {
    try {
      const user = await authApi.me();
      await authStorage.setUser(user);
      return user;
    } catch (error) {
      return rejectWithValue(normaliseApiError(error).message);
    }
  },
);

/** Clears the persisted session; the API is stateless so there is nothing to call. */
export const logout = createAsyncThunk('auth/logout', async () => {
  setAccessToken(null);
  await authStorage.clear();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Lets a screen dismiss an error banner without firing a request. */
    clearAuthError(state) {
      state.error = null;
    },
    /**
     * Called by the Axios 401 handler. Redux is reset synchronously so the
     * navigator switches to the auth stack immediately.
     */
    sessionExpired(state) {
      state.user = null;
      state.token = null;
      state.loading = false;
      state.error = 'Your session has expired. Please log in again.';
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.loading = true;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.user = action.payload?.user ?? null;
        state.token = action.payload?.token ?? null;
      })
      .addCase(restoreSession.rejected, (state) => {
        // Still "initialized": the app must leave the splash screen either way.
        state.loading = false;
        state.initialized = true;
        state.user = null;
        state.token = null;
      });

    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Unable to log in. Please try again.';
      });

    builder
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Unable to create your account. Please try again.';
      });

    builder.addCase(fetchProfile.fulfilled, (state, action) => {
      state.user = action.payload;
    });

    builder.addCase(logout.fulfilled, (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
      state.loading = false;
    });
  },
});

export const { clearAuthError, sessionExpired, setUser } = authSlice.actions;
export default authSlice.reducer;
