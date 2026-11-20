import { createSlice } from '@reduxjs/toolkit';
import { triggerToast } from './toastSlice';
import { favoritesApi } from '../../services/api';

/**
 * Obtient l'identifiant de l'utilisateur actif pour isoler strictement les favoris
 */
const getCurrentUserId = () => {
  try {
    const raw = localStorage.getItem('tiki_auth_user');
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.id) return u.id;
    }
  } catch {}
  return null;
};

const getStorageKey = () => {
  const uid = getCurrentUserId();
  return uid ? `tk-fav-${uid}` : 'tk-fav-guest';
};

const getInitialFavorites = () => {
  try {
    const stored = localStorage.getItem(getStorageKey());
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const initialState = {
  items: getInitialFavorites(),
};

export const favoritesSlice = createSlice({
  name: 'favorites',
  initialState,
  reducers: {
    toggleFavoriteAction: (state, action) => {
      const id = action.payload;
      const index = state.items.indexOf(id);
      if (index > -1) {
        state.items.splice(index, 1);
      } else {
        state.items.push(id);
      }
      try {
        localStorage.setItem(getStorageKey(), JSON.stringify(state.items));
      } catch (err) {
        console.error('Erreur sauvegarde localStorage favoris:', err);
      }
    },
    setFavoriteStatus: (state, action) => {
      const { id, isFavorite } = action.payload;
      const index = state.items.indexOf(id);
      if (isFavorite && index === -1) {
        state.items.push(id);
      } else if (!isFavorite && index > -1) {
        state.items.splice(index, 1);
      }
      try {
        localStorage.setItem(getStorageKey(), JSON.stringify(state.items));
      } catch (err) {
        console.error('Erreur sauvegarde localStorage favoris:', err);
      }
    },
    setFavorites: (state, action) => {
      state.items = Array.isArray(action.payload) ? action.payload : [];
      try {
        localStorage.setItem(getStorageKey(), JSON.stringify(state.items));
      } catch (err) {}
    },
  },
});

export const { toggleFavoriteAction, setFavoriteStatus, setFavorites } = favoritesSlice.actions;

// Thunk pour toggler les favoris avec appel API Laravel / MySQL + notification toast
export const toggleFavoriteWithToast = (idOrPayload) => async (dispatch, getState) => {
  let id = idOrPayload;
  let payload = {};

  if (typeof idOrPayload === 'object' && idOrPayload !== null) {
    if (idOrPayload.type === 'car' || idOrPayload.car_id) {
      const carId = Number(idOrPayload.car_id || idOrPayload.id);
      payload = { type: 'car', id: carId, car_id: carId };
      id = `car-${carId}`;
    } else {
      const propId = Number(idOrPayload.property_id || idOrPayload.id);
      payload = { type: 'property', id: propId, property_id: propId };
      id = propId;
    }
  } else if (typeof idOrPayload === 'string' && idOrPayload.startsWith('car-')) {
    const carId = parseInt(idOrPayload.replace('car-', ''), 10);
    payload = { type: 'car', id: carId, car_id: carId };
    id = `car-${carId}`;
  } else {
    const propId = Number(idOrPayload);
    payload = { type: 'property', id: propId, property_id: propId };
    id = propId;
  }

  // Action optimiste immédiate dans le store
  dispatch(toggleFavoriteAction(id));

  try {
    const res = await favoritesApi.toggleFavorite(payload);
    if (res?.message) {
      dispatch(triggerToast(res.message));
    }
    // Si l'API retourne la liste complète des favoris MySQL mis à jour
    if (Array.isArray(res?.favorite_ids)) {
      dispatch(setFavorites(res.favorite_ids));
    } else if (typeof res?.is_favorite === 'boolean') {
      dispatch(setFavoriteStatus({ id, isFavorite: res.is_favorite }));
    }
    return res;
  } catch (err) {
    console.warn('[Favorites] Synchronisation locale (mode invité ou hors-ligne)', err);
    const exists = getState().favorites.items.includes(id);
    dispatch(triggerToast(exists ? 'Ajouté à vos favoris' : 'Retiré des favoris'));
    return { success: false };
  }
};

// Selectors
export const selectFavorites = (state) => state.favorites.items;
export const selectIsFavorite = (id) => (state) => state.favorites.items.includes(id);

export default favoritesSlice.reducer;
