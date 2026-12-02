import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { carsApi } from '../../services/api';

/**
 * Thunk asynchrone pour charger les véhicules avec pattern Stale-While-Revalidate
 */
export const fetchCarsThunk = createAsyncThunk(
  'cars/fetchCars',
  async (params = {}, { rejectWithValue }) => {
    try {
      const data = await carsApi.getAll(params.category || null, params.options || {});
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return rejectWithValue(error.message || 'Erreur lors du chargement des véhicules');
    }
  }
);

const initialState = {
  items: [],
  isLoading: true, // true au démarrage pour afficher directement les skeletons
  isRevalidating: false,
  error: null,
  lastFetchedAt: null,
};

const carsSlice = createSlice({
  name: 'cars',
  initialState,
  reducers: {
    setCarsList(state, action) {
      state.items = action.payload || [];
      state.isLoading = false;
    },
    addCarToList(state, action) {
      if (action.payload) {
        // Éviter les doublons par ID
        const exists = state.items.some((c) => String(c.id) === String(action.payload.id));
        if (!exists) {
          state.items.unshift(action.payload);
        }
      }
    },
    updateCarInList(state, action) {
      if (action.payload && action.payload.id) {
        const index = state.items.findIndex((c) => String(c.id) === String(action.payload.id));
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload };
        }
      }
    },
    removeCar(state, action) {
      const idToRemove = action.payload;
      state.items = state.items.filter((c) => String(c.id) !== String(idToRemove));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCarsThunk.pending, (state) => {
        // Si nous avons déjà des éléments en cache, on ne bloque pas l'UI avec un loader
        if (state.items.length === 0) {
          state.isLoading = true;
        } else {
          state.isRevalidating = true;
        }
        state.error = null;
      })
      .addCase(fetchCarsThunk.fulfilled, (state, action) => {
        state.items = action.payload;
        state.isLoading = false;
        state.isRevalidating = false;
        state.lastFetchedAt = Date.now();
        state.error = null;
      })
      .addCase(fetchCarsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.isRevalidating = false;
        state.error = action.payload || 'Erreur inconnue';
      });
  },
});

export const { setCarsList, addCarToList, updateCarInList, removeCar } = carsSlice.actions;

// Selectors
export const selectCars = (state) => state.cars?.items || [];
export const selectCarsLoading = (state) => state.cars?.isLoading ?? false;
export const selectCarsRevalidating = (state) => state.cars?.isRevalidating ?? false;
export const selectCarsError = (state) => state.cars?.error || null;
export const selectCarsLastFetchedAt = (state) => state.cars?.lastFetchedAt || null;

export default carsSlice.reducer;
