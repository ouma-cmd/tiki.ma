import { createSlice } from '@reduxjs/toolkit';
import { triggerToast } from './toastSlice';

const STORAGE_KEY = 'tk-fav';

const getInitialFavorites = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
      } catch (err) {
        console.error('Erreur sauvegarde localStorage favoris:', err);
      }
    },
    setFavorites: (state, action) => {
      state.items = action.payload;
    },
  },
});

export const { toggleFavoriteAction, setFavorites } = favoritesSlice.actions;

// Thunk pour toggler les favoris avec notification toast
export const toggleFavoriteWithToast = (id) => (dispatch, getState) => {
  const exists = getState().favorites.items.includes(id);
  dispatch(toggleFavoriteAction(id));
  dispatch(triggerToast(exists ? 'Retiré des favoris' : 'Ajouté à vos favoris'));
};

// Selectors
export const selectFavorites = (state) => state.favorites.items;
export const selectIsFavorite = (id) => (state) => state.favorites.items.includes(id);

export default favoritesSlice.reducer;
