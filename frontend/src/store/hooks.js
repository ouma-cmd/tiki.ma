import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { authApi } from '../services';
import {
  selectCars,
  selectCarsLoading,
  selectCarsRevalidating,
  selectCarsError,
  selectCarsLastFetchedAt,
  fetchCarsThunk,
  setCarsList,
  addCarToList,
  updateCarInList,
  removeCar,
} from './slices/carsSlice';
import {
  selectProperties,
  selectPropertiesLoading,
  selectPropertiesRevalidating,
  selectPropertiesError,
  selectPropertiesLastFetchedAt,
  fetchPropertiesThunk,
  setPropertiesList,
  addPropertyToList,
  updatePropertyInList,
  removeProperty,
} from './slices/propertiesSlice';
import {
  selectAuth,
  selectCurrentUser,
  selectIsAuthenticated,
  selectUserRole,
  selectIsHost,
  login,
  register,
  loginDemo,
  logout,
  switchRole,
} from './slices/authSlice';
import {
  triggerToast,
  selectToast,
} from './slices/toastSlice';
import {
  selectFavorites,
  toggleFavoriteWithToast,
  setFavoriteStatus,
  setFavorites,
} from './slices/favoritesSlice';
import {
  selectBooking,
  selectSelectedProperty,
  selectArrivalDate,
  selectDepartureDate,
  selectGuestsCount,
  selectAirportTransfer,
  selectCarRental,
  selectBookingStep,
  selectBookingRef,
  selectTravelerInfo,
  selectNights,
  selectPricing,
  setSelectedProperty,
  selectPropertyForBooking,
  setArrivalDate,
  setDepartureDate,
  setGuestsCount,
  setAirportTransfer,
  setCarRental,
  setBookingStep,
  setBookingRef,
  setTravelerInfo,
  confirmReservation,
} from './slices/bookingSlice';

// 1. Hooks de base Redux
export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;

// 2. Hook useAuth() connecté au Store Redux
export const useAuth = () => {
  const dispatch = useDispatch();
  const auth = useSelector(selectAuth);

  return {
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    role: auth.role,
    isHost: auth.isHost,
    login: (userData) => dispatch(login(userData)),
    register: (userData) => dispatch(register(userData)),
    loginDemo: (roleKey) => dispatch(loginDemo(roleKey)),
    switchRole: async (newRole) => {
      try {
        await authApi.switchRole(newRole);
      } catch (err) {
        // Fallback local
      }
      dispatch(switchRole(newRole));
    },
    logout: async () => {
      try {
        sessionStorage.setItem('tiki_logging_out', '1');
        sessionStorage.removeItem('tiki_pending_favorite');
      } catch {}
      try {
        await authApi.logout();
      } catch (err) {
        // Fallback silencieux en cas d'erreur réseau
      } finally {
        dispatch(setFavorites([]));
        dispatch(logout());
        try {
          sessionStorage.removeItem('tiki_logging_out');
        } catch {}
      }
    },
  };
};

// 3. Hook useToast() connecté au Store Redux
export const useToast = () => {
  const dispatch = useDispatch();
  const toast = useSelector(selectToast);
  const showToast = useCallback((message) => dispatch(triggerToast(message)), [dispatch]);

  return {
    toastMessage: toast.message,
    visible: toast.visible,
    showToast,
  };
};

// 4. Hook useFavorites() connecté au Store Redux & MySQL
export const useFavorites = () => {
  const dispatch = useDispatch();
  const favorites = useSelector(selectFavorites) || [];

  return {
    favorites,
    isFavorite: (id, type = null) => {
      if (!id) return false;
      const strId = String(id);
      if (type === 'car' || strId.startsWith('car-') || strId.startsWith('vehicle-')) {
        const rawCarId = strId.replace(/^(car-|vehicle-)/, '');
        return favorites.some((fav) => {
          const f = String(fav);
          return f === `car-${rawCarId}` || f === `vehicle-${rawCarId}`;
        });
      }
      // Logement (property)
      const rawPropId = strId.replace(/^(prop-|property-)/, '');
      return favorites.some((fav) => {
        const f = String(fav);
        return f === rawPropId || f === `prop-${rawPropId}` || f === `property-${rawPropId}`;
      });
    },
    toggleFavorite: (idOrPayload, e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      return dispatch(toggleFavoriteWithToast(idOrPayload));
    },
    syncFavoriteStatus: (id, isFavorite) => {
      dispatch(setFavoriteStatus({ id, isFavorite }));
    },
    setAllFavorites: (items) => {
      dispatch(setFavorites(items));
    },
  };
};

// 5. Hook useBooking() / useReservation() connecté au Store Redux
export const useBooking = () => {
  const dispatch = useDispatch();
  const booking = useSelector(selectBooking);
  const nights = useSelector(selectNights);
  const pricing = useSelector(selectPricing);

  return {
    selectedProperty: booking.selectedProperty,
    arrivalDate: booking.arrivalDate,
    departureDate: booking.departureDate,
    guestsCount: booking.guestsCount,
    airportTransfer: booking.airportTransfer,
    carRental: booking.carRental,
    bookingStep: booking.bookingStep,
    bookingRef: booking.bookingRef,
    travelerInfo: booking.travelerInfo,
    nights,
    pricing,
    setSelectedProperty: (prop) => dispatch(setSelectedProperty(prop)),
    selectPropertyForBooking: (prop) => dispatch(selectPropertyForBooking(prop)),
    setArrivalDate: (date) => dispatch(setArrivalDate(date)),
    setDepartureDate: (date) => dispatch(setDepartureDate(date)),
    setGuestsCount: (guests) => dispatch(setGuestsCount(guests)),
    setAirportTransfer: (val) => dispatch(setAirportTransfer(val)),
    setCarRental: (val) => dispatch(setCarRental(val)),
    setBookingStep: (step) => dispatch(setBookingStep(step)),
    setBookingRef: (ref) => dispatch(setBookingRef(ref)),
    setTravelerInfo: (info) => dispatch(setTravelerInfo(info)),
    confirmReservation: (ref) => dispatch(confirmReservation(ref)),
  };
};

export const useReservation = useBooking;

// 6. Hook useCars() connecté au Store Redux (Cache Stale-While-Revalidate)
export const useCars = () => {
  const dispatch = useDispatch();
  const cars = useSelector(selectCars);
  const isLoading = useSelector(selectCarsLoading);
  const isRevalidating = useSelector(selectCarsRevalidating);
  const error = useSelector(selectCarsError);
  const lastFetchedAt = useSelector(selectCarsLastFetchedAt);

  const loadCars = useCallback(
    (params = {}, force = false) => {
      // Si les données sont déjà en cache et qu'on ne force pas, pas besoin d'écraser
      return dispatch(fetchCarsThunk(params));
    },
    [dispatch]
  );

  return {
    cars,
    isLoading,
    isRevalidating,
    error,
    lastFetchedAt,
    loadCars,
    setCars: (list) => dispatch(setCarsList(list)),
    addCar: (car) => dispatch(addCarToList(car)),
    updateCar: (car) => dispatch(updateCarInList(car)),
    deleteCar: (id) => dispatch(removeCar(id)),
  };
};

// 7. Hook useProperties() connecté au Store Redux (Cache Stale-While-Revalidate)
export const useProperties = () => {
  const dispatch = useDispatch();
  const properties = useSelector(selectProperties);
  const isLoading = useSelector(selectPropertiesLoading);
  const isRevalidating = useSelector(selectPropertiesRevalidating);
  const error = useSelector(selectPropertiesError);
  const lastFetchedAt = useSelector(selectPropertiesLastFetchedAt);

  const loadProperties = useCallback(
    (filters = {}) => {
      return dispatch(fetchPropertiesThunk(filters));
    },
    [dispatch]
  );

  return {
    properties,
    isLoading,
    isRevalidating,
    error,
    lastFetchedAt,
    loadProperties,
    setProperties: (list) => dispatch(setPropertiesList(list)),
    addProperty: (property) => dispatch(addPropertyToList(property)),
    updateProperty: (property) => dispatch(updatePropertyInList(property)),
    deleteProperty: (id) => dispatch(removeProperty(id)),
  };
};

