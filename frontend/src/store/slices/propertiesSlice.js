import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { propertiesApi } from '../../services/api';

/**
 * Thunk asynchrone pour charger les hébergements avec pattern Stale-While-Revalidate
 */
export const fetchPropertiesThunk = createAsyncThunk(
  'properties/fetchProperties',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const data = await propertiesApi.getAll(filters);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return rejectWithValue(error.message || 'Erreur lors du chargement des hébergements');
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

const propertiesSlice = createSlice({
  name: 'properties',
  initialState,
  reducers: {
    setPropertiesList(state, action) {
      state.items = action.payload || [];
      state.isLoading = false;
    },
    addPropertyToList(state, action) {
      if (action.payload) {
        const exists = state.items.some((p) => String(p.id) === String(action.payload.id));
        if (!exists) {
          state.items.unshift(action.payload);
        }
      }
    },
    updatePropertyInList(state, action) {
      if (action.payload && action.payload.id) {
        const index = state.items.findIndex((p) => String(p.id) === String(action.payload.id));
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload };
        }
      }
    },
    removeProperty(state, action) {
      const idToRemove = action.payload;
      state.items = state.items.filter((p) => String(p.id) !== String(idToRemove));
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPropertiesThunk.pending, (state) => {
        if (state.items.length === 0) {
          state.isLoading = true;
        } else {
          state.isRevalidating = true;
        }
        state.error = null;
      })
      .addCase(fetchPropertiesThunk.fulfilled, (state, action) => {
        state.items = action.payload;
        state.isLoading = false;
        state.isRevalidating = false;
        state.lastFetchedAt = Date.now();
        state.error = null;
      })
      .addCase(fetchPropertiesThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.isRevalidating = false;
        state.error = action.payload || 'Erreur inconnue';
      });
  },
});

export const { setPropertiesList, addPropertyToList, updatePropertyInList, removeProperty } =
  propertiesSlice.actions;

// Selectors
export const selectProperties = (state) => state.properties?.items || [];
export const selectPropertiesLoading = (state) => state.properties?.isLoading ?? false;
export const selectPropertiesRevalidating = (state) => state.properties?.isRevalidating ?? false;
export const selectPropertiesError = (state) => state.properties?.error || null;
export const selectPropertiesLastFetchedAt = (state) => state.properties?.lastFetchedAt || null;

export default propertiesSlice.reducer;
