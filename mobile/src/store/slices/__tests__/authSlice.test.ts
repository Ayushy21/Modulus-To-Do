import type { User } from '../../../types';
import authReducer, {
  clearAuthError,
  login,
  logout,
  register,
  restoreSession,
  sessionExpired,
  setUser,
} from '../authSlice';

const user: User = { id: 'user-1', email: 'demo@example.com', name: 'Demo User' };
const initialState = authReducer(undefined, { type: '@@INIT' });

describe('authSlice — initial state', () => {
  it('starts signed out and uninitialised so the splash screen shows', () => {
    expect(initialState).toEqual({
      user: null,
      token: null,
      loading: false,
      initialized: false,
      error: null,
    });
  });
});

describe('authSlice — session restoration', () => {
  it('restores the user when the stored token is still valid', () => {
    const state = authReducer(
      initialState,
      restoreSession.fulfilled({ user, token: 'jwt' }, 'id', undefined),
    );

    expect(state.user).toEqual(user);
    expect(state.token).toBe('jwt');
    expect(state.initialized).toBe(true);
  });

  it('finishes initialisation signed out when there is no token', () => {
    const state = authReducer(initialState, restoreSession.fulfilled(null, 'id', undefined));

    expect(state.user).toBeNull();
    expect(state.initialized).toBe(true);
  });

  it('still initialises when restoration fails, so the app leaves the splash screen', () => {
    const state = authReducer(initialState, restoreSession.rejected(null, 'id', undefined));

    expect(state.initialized).toBe(true);
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
  });
});

describe('authSlice — login', () => {
  it('signs the user in on success', () => {
    const state = authReducer(
      initialState,
      login.fulfilled({ user, token: 'jwt' }, 'id', { email: 'a', password: 'b' }),
    );

    expect(state.user).toEqual(user);
    expect(state.token).toBe('jwt');
    expect(state.error).toBeNull();
    expect(state.loading).toBe(false);
  });

  it('shows the server message on invalid credentials', () => {
    const action = {
      ...login.rejected(null, 'id', { email: 'a', password: 'b' }),
      payload: 'Invalid email or password',
    };
    const state = authReducer(initialState, action);

    expect(state.error).toBe('Invalid email or password');
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
  });

  it('clears a stale error when a new attempt begins', () => {
    const withError = { ...initialState, error: 'Invalid email or password' };
    const state = authReducer(withError, login.pending('id', { email: 'a', password: 'b' }));

    expect(state.error).toBeNull();
    expect(state.loading).toBe(true);
  });
});

describe('authSlice — register', () => {
  it('signs the user straight in after registering', () => {
    const state = authReducer(
      initialState,
      register.fulfilled({ user, token: 'jwt' }, 'id', { email: 'a', password: 'b' }),
    );

    expect(state.user).toEqual(user);
    expect(state.token).toBe('jwt');
  });

  it('surfaces the duplicate-email message', () => {
    const action = {
      ...register.rejected(null, 'id', { email: 'a', password: 'b' }),
      payload: 'An account with this email already exists',
    };

    expect(authReducer(initialState, action).error).toBe(
      'An account with this email already exists',
    );
  });
});

describe('authSlice — logout and expiry', () => {
  const signedIn = { ...initialState, user, token: 'jwt', initialized: true };

  it('clears the session on logout', () => {
    const state = authReducer(signedIn, logout.fulfilled(undefined, 'id', undefined));

    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.error).toBeNull();
  });

  it('clears the session and explains why when a 401 arrives', () => {
    const state = authReducer(signedIn, sessionExpired());

    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.error).toBe('Your session has expired. Please log in again.');
  });
});

describe('authSlice — misc reducers', () => {
  it('dismisses an error banner', () => {
    expect(authReducer({ ...initialState, error: 'boom' }, clearAuthError()).error).toBeNull();
  });

  it('updates the cached profile', () => {
    const updated = { ...user, name: 'Renamed' };
    expect(authReducer(initialState, setUser(updated)).user).toEqual(updated);
  });
});
