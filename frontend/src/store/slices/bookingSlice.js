import { createSlice } from '@reduxjs/toolkit';
import { propertiesApi } from '../../services';
import { triggerToast } from './toastSlice';

const initialState = {
  selectedProperty: propertiesApi.getInitial?.()[0] || null,
  arrivalDate: '2026-11-13',
  departureDate: '2026-11-18',
  guestsCount: '2 voyageurs',
  airportTransfer: false,
  carRental: false,
  bookingStep: 2,
  bookingRef: '',
  travelerInfo: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    nationality: 'France',
    message: '',
  },
};

export const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    setSelectedProperty: (state, action) => {
      state.selectedProperty = action.payload;
    },
    selectPropertyForBooking: (state, action) => {
      state.selectedProperty = action.payload;
      state.bookingStep = 2;
    },
    setArrivalDate: (state, action) => {
      state.arrivalDate = action.payload;
    },
    setDepartureDate: (state, action) => {
      state.departureDate = action.payload;
    },
    setGuestsCount: (state, action) => {
      state.guestsCount = action.payload;
    },
    setAirportTransfer: (state, action) => {
      state.airportTransfer = action.payload;
    },
    setCarRental: (state, action) => {
      state.carRental = action.payload;
    },
    setBookingStep: (state, action) => {
      state.bookingStep = action.payload;
    },
    setBookingRef: (state, action) => {
      state.bookingRef = action.payload;
    },
    setTravelerInfo: (state, action) => {
      state.travelerInfo = {
        ...state.travelerInfo,
        ...action.payload,
      };
    },
    confirmReservationAction: (state, action) => {
      state.bookingRef = action.payload;
      state.bookingStep = 4;
    },
    resetBooking: () => initialState,
  },
});

export const {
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
  confirmReservationAction,
  resetBooking,
} = bookingSlice.actions;

// Thunk de confirmation avec génération de référence et toast
export const confirmReservation = () => (dispatch) => {
  const refCode = 'TK-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  dispatch(confirmReservationAction(refCode));
  dispatch(triggerToast('Réservation confirmée !'));
};

// Selectors
export const selectBooking = (state) => state.booking;
export const selectSelectedProperty = (state) => state.booking.selectedProperty;
export const selectArrivalDate = (state) => state.booking.arrivalDate;
export const selectDepartureDate = (state) => state.booking.departureDate;
export const selectGuestsCount = (state) => state.booking.guestsCount;
export const selectAirportTransfer = (state) => state.booking.airportTransfer;
export const selectCarRental = (state) => state.booking.carRental;
export const selectBookingStep = (state) => state.booking.bookingStep;
export const selectBookingRef = (state) => state.booking.bookingRef;
export const selectTravelerInfo = (state) => state.booking.travelerInfo;

// Sélecteur mémoïsé / dérivé pour le nombre de nuits
export const selectNights = (state) => {
  const { arrivalDate, departureDate } = state.booking;
  if (!arrivalDate || !departureDate) return 1;
  const diff = Math.round((new Date(departureDate) - new Date(arrivalDate)) / 864e5);
  return Math.max(1, diff || 1);
};

// Sélecteur dérivé pour la tarification détaillée
export const selectPricing = (state) => {
  const { selectedProperty, airportTransfer, carRental } = state.booking;
  const nights = selectNights(state);
  const pricePerNight = selectedProperty?.price || 1000;
  const base = pricePerNight * nights;
  const fee = base * 0.1;
  const optionsTotal = (airportTransfer ? 400 : 0) + (carRental ? 350 * nights : 0);
  const tva = (base + fee + optionsTotal) * 0.1;
  const total = base + fee + optionsTotal + tva;

  return {
    pricePerNight,
    base,
    fee,
    optionsTotal,
    tva,
    total,
  };
};

export default bookingSlice.reducer;
