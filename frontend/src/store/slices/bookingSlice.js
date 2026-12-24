import { createSlice, createSelector } from '@reduxjs/toolkit';
import { propertiesApi } from '../../services';
import { triggerToast } from './toastSlice';

const formatOffsetIso = (daysOffset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
};

const initialState = {
  selectedProperty: propertiesApi.getInitial?.()[0] || null,
  arrivalDate: formatOffsetIso(0),
  departureDate: formatOffsetIso(5),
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

// Thunk de confirmation avec prise en compte de la référence backend réelle
export const confirmReservation = (customRef) => (dispatch) => {
  const refCode = customRef || ('TK-' + Math.random().toString(36).slice(2, 8).toUpperCase());
  dispatch(confirmReservationAction(refCode));
  dispatch(triggerToast('Demande transmise à l\'hôte !'));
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

export const selectBookingState = (state) => state.booking;

// Sélecteur mémoïsé / dérivé pour le nombre de nuits
export const selectNights = createSelector(
  [(state) => state.booking?.arrivalDate, (state) => state.booking?.departureDate],
  (arrivalDate, departureDate) => {
    if (!arrivalDate || !departureDate) return 1;
    const diff = Math.round((new Date(departureDate) - new Date(arrivalDate)) / 864e5);
    return Math.max(1, diff || 1);
  }
);

// Sélecteur mémoïsé dérivé pour la tarification détaillée
export const selectPricing = createSelector(
  [(state) => state.booking?.selectedProperty?.price, selectNights],
  (propertyPrice, nights) => {
    const pricePerNight = propertyPrice || 1000;
    const base = pricePerNight * nights;
    const fee = Math.round(base * 0.08);
    const tva = Math.round((base + fee) * 0.1);
    const total = base + fee + tva;

    return {
      pricePerNight,
      base,
      fee,
      optionsTotal: 0,
      tva,
      total,
    };
  }
);

export default bookingSlice.reducer;
