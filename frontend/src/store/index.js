import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import bookingReducer from './slices/bookingSlice';
import favoritesReducer from './slices/favoritesSlice';
import toastReducer from './slices/toastSlice';
import carsReducer from './slices/carsSlice';
import propertiesReducer from './slices/propertiesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    booking: bookingReducer,
    favorites: favoritesReducer,
    toast: toastReducer,
    cars: carsReducer,
    properties: propertiesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export * from './slices/authSlice';
export * from './slices/bookingSlice';
export * from './slices/favoritesSlice';
export * from './slices/toastSlice';
export * from './slices/carsSlice';
export * from './slices/propertiesSlice';
export * from './hooks';

export default store;
