import { configureStore } from '@reduxjs/toolkit';

import { setUnauthorizedHandler } from '../api/client';
import authReducer, { sessionExpired } from './slices/authSlice';
import taskReducer from './slices/taskSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tasks: taskReducer,
  },
});

/**
 * Bridges the Axios layer to Redux.
 *
 * The interceptor cannot import the store directly without a cycle
 * (store → slices → api/client → store), so the client exposes a hook and the
 * store registers into it once, here. When any request comes back 401, the
 * session is cleared centrally and the navigator falls back to the auth stack —
 * no screen has to think about expired tokens.
 */
setUnauthorizedHandler(() => {
  store.dispatch(sessionExpired());
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
