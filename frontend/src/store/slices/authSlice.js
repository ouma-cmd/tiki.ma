import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'tiki_auth_user';

// Comptes démo préconfigurés avec leurs mots de passe valides
export const DEMO_ACCOUNTS = {
  admin: {
    id: 1,
    name: 'Admin Tiki',
    email: 'admin@tiki.ma',
    role: 'admin',
    passwords: ['tiki12345', 'admin1234', '12345678', 'tiki2026', 'admin@tiki.ma'],
  },
  immo: {
    id: 2,
    name: 'Karim (Hôte Immo)',
    email: 'immo@tiki.ma',
    role: 'immo',
    passwords: ['tiki12345', 'immo1234', '12345678', 'tiki2026', 'immo@tiki.ma'],
  },
  auto: {
    id: 3,
    name: 'Youssef (Flotte Auto)',
    email: 'auto@tiki.ma',
    role: 'auto',
    passwords: ['tiki12345', 'auto1234', '12345678', 'tiki2026', 'auto@tiki.ma'],
  },
  user: {
    id: 4,
    name: 'Sara (Voyageur)',
    email: 'user@tiki.ma',
    role: 'user',
    passwords: ['tiki12345', 'user1234', '12345678', 'tiki2026', 'user@tiki.ma'],
  },
  driver: {
    id: 5,
    name: 'Hamid B. (Chauffeur VIP)',
    email: 'hamid@tiki.ma',
    role: 'driver',
    passwords: ['password123', 'tiki12345', '12345678'],
  },
};

// Initial state depuis localStorage
const getInitialUser = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (parsed?.role === 'traveler') parsed.role = 'user';
    if (parsed?.role === 'host' || parsed?.role === 'mmo') parsed.role = 'immo';
    if (parsed?.email) {
      const em = parsed.email.toLowerCase().trim();
      if (em === 'immo@tiki.ma' || em === 'mmo@tiki.ma') {
        parsed.role = 'immo';
        parsed.email = 'immo@tiki.ma';
      }
    }
    return parsed;
  } catch {
    return null;
  }
};

const initialUser = getInitialUser();

const initialState = {
  user: initialUser,
  isAuthenticated: Boolean(initialUser),
  role: initialUser?.role || null,
  isHost: initialUser?.role === 'immo' || initialUser?.role === 'auto' || initialUser?.role === 'admin',
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    login: (state, action) => {
      const userData = action.payload;
      let userRole = userData.role || 'user';
      if (userRole === 'traveler') userRole = 'user';
      if (userRole === 'host' || userRole === 'mmo') userRole = 'immo';

      const emailLower = userData.email ? userData.email.trim().toLowerCase() : '';
      if (emailLower === 'immo@tiki.ma' || emailLower === 'mmo@tiki.ma') {
        userRole = 'immo';
      }

      const newUser = {
        id: userData.id || Date.now(),
        name: userData.name || userData.email?.split('@')[0] || 'Utilisateur',
        email: emailLower === 'mmo@tiki.ma' ? 'immo@tiki.ma' : userData.email,
        role: userRole,
        token: userData.token || `tiki_tk_${Date.now()}`,
      };

      state.user = newUser;
      state.isAuthenticated = true;
      state.role = userRole;
      state.isHost = userRole === 'immo' || userRole === 'auto' || userRole === 'admin';

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
        if (newUser.token) {
          localStorage.setItem('token', newUser.token);
          localStorage.setItem('auth_token', newUser.token);
        }
      } catch (err) {
        console.error('Erreur sauvegarde localStorage auth:', err);
      }
    },

    register: (state, action) => {
      authSlice.caseReducers.login(state, action);
    },

    loginDemo: (state, action) => {
      const roleKey = action.payload;
      const key = (roleKey === 'mmo' || roleKey === 'host') ? 'immo' : roleKey;
      const demo = DEMO_ACCOUNTS[key];
      if (demo) {
        authSlice.caseReducers.login(state, {
          payload: { ...demo, token: `mock_jwt_${demo.role}_2026` },
        });
      }
    },

    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.role = null;
      state.isHost = false;

      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('token');
        localStorage.removeItem('auth_token');
      } catch (err) {
        console.error('Erreur suppression localStorage auth:', err);
      }
    },
  },
});

export const { login, register, loginDemo, logout } = authSlice.actions;

// Selectors
export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectUserRole = (state) => state.auth.role;
export const selectIsHost = (state) => state.auth.isHost;

export default authSlice.reducer;
