import { createSlice } from '@reduxjs/toolkit';

const STORAGE_KEY = 'tiki_auth_user';

// Comptes réels synchronisés avec la table `users` de MySQL tiki_ma
export const DEMO_ACCOUNTS = {
  admin: {
    id: 14,
    name: 'Super Administrateur',
    email: 'admin@tiki.ma',
    role: 'admin',
    passwords: ['12345678', 'admin1234', 'tiki12345'],
  },
  immo: {
    id: 12,
    name: 'Youssef Benkirane',
    email: 'immo@tiki.ma',
    role: 'host',
    passwords: ['12345678', 'immo1234', 'tiki12345'],
  },
  host: {
    id: 12,
    name: 'Youssef Benkirane',
    email: 'immo@tiki.ma',
    role: 'host',
    passwords: ['12345678', 'immo1234', 'tiki12345'],
  },
  auto: {
    id: 13,
    name: 'Prestige Auto Maroc',
    email: 'auto@tiki.ma',
    role: 'auto',
    passwords: ['12345678', 'auto1234', 'tiki12345'],
  },
  user: {
    id: 11,
    name: 'Sara Mansouri',
    email: 'user@tiki.ma',
    role: 'traveler',
    passwords: ['12345678', 'user1234', 'tiki12345'],
  },
  traveler: {
    id: 11,
    name: 'Sara Mansouri',
    email: 'user@tiki.ma',
    role: 'traveler',
    passwords: ['12345678', 'user1234', 'tiki12345'],
  },
  mixte: {
    id: 35,
    name: 'Karim El Mansouri',
    email: 'mixte@tiki.ma',
    role: 'mixte',
    passwords: ['12345678', 'mixte1234', 'tiki12345'],
  },
  profile: {
    id: 35,
    name: 'Karim El Mansouri',
    email: 'mixte@tiki.ma',
    role: 'mixte',
    passwords: ['12345678', 'mixte1234', 'tiki12345'],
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
  isHost: initialUser?.role === 'immo' || initialUser?.role === 'auto' || initialUser?.role === 'admin' || initialUser?.role === 'mixte',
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
      if (userRole === 'mixte' || userRole === 'mixed' || userRole === 'profile') userRole = 'mixte';

      const emailLower = userData.email ? userData.email.trim().toLowerCase() : '';
      if (emailLower === 'immo@tiki.ma' || emailLower === 'mmo@tiki.ma') {
        userRole = 'immo';
      }
      if (emailLower === 'mixte@tiki.ma') {
        userRole = 'mixte';
      }

      const newUser = {
        id: userData.id || Date.now(),
        name: userData.name || userData.email?.split('@')[0] || 'Utilisateur',
        email: emailLower === 'mmo@tiki.ma' ? 'immo@tiki.ma' : userData.email,
        role: userRole,
        active_role: userData.active_role || userRole,
        roles: userData.roles || [userRole],
        token: userData.token || `tiki_tk_${Date.now()}`,
      };

      state.user = newUser;
      state.isAuthenticated = true;
      state.role = userRole;
      state.isHost = userRole === 'immo' || userRole === 'auto' || userRole === 'admin' || userRole === 'mixte';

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
        localStorage.removeItem('tiki_token');
        localStorage.removeItem('sanctum_token');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('tiki_cached_user_conversations');
        localStorage.removeItem('tiki_immo_conversations');
        localStorage.removeItem('tiki_active_driver_chat_id');
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith('tiki_chat_threads_')) {
            localStorage.removeItem(k);
          }
        });
        sessionStorage.removeItem('tiki_pending_favorite');
      } catch (err) {
        console.error('Erreur suppression localStorage auth:', err);
      }
    },

    switchRole: (state, action) => {
      const newRole = action.payload;
      let effectiveRole = newRole;
      if (effectiveRole === 'traveler') effectiveRole = 'user';
      if (effectiveRole === 'host' || effectiveRole === 'mmo') effectiveRole = 'immo';

      state.role = effectiveRole;
      state.isHost = ['immo', 'host', 'auto', 'mixte', 'admin'].includes(effectiveRole);
      if (state.user) {
        state.user.role = effectiveRole;
        state.user.active_role = effectiveRole;
        if (!Array.isArray(state.user.roles)) state.user.roles = [];
        if (!state.user.roles.includes(effectiveRole)) {
          state.user.roles.push(effectiveRole);
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state.user));
        } catch (err) {}
      }
    },
  },
});

export const { login, register, loginDemo, logout, switchRole } = authSlice.actions;

// Selectors
export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectUserRole = (state) => state.auth.role;
export const selectIsHost = (state) => state.auth.isHost;

export default authSlice.reducer;
