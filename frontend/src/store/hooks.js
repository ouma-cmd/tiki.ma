import { useDispatch, useSelector } from 'react-redux';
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
} from './slices/authSlice';
import {
  triggerToast,
  selectToast,
} from './slices/toastSlice';
import {
  selectFavorites,
  toggleFavoriteWithToast,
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
    logout: () => dispatch(logout()),
  };
};

// 3. Hook useToast() connecté au Store Redux
export const useToast = () => {
  const dispatch = useDispatch();
  const toast = useSelector(selectToast);

  return {
    toastMessage: toast.message,
    visible: toast.visible,
    showToast: (message) => dispatch(triggerToast(message)),
  };
};

// 4. Hook useFavorites() connecté au Store Redux
export const useFavorites = () => {
  const dispatch = useDispatch();
  const favorites = useSelector(selectFavorites);

  return {
    favorites,
    isFavorite: (id) => favorites.includes(id),
    toggleFavorite: (id, e) => {
      if (e && e.stopPropagation) e.stopPropagation();
      dispatch(toggleFavoriteWithToast(id));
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
    confirmReservation: () => dispatch(confirmReservation()),
  };
};

export const useReservation = useBooking;
