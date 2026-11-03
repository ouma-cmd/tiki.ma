import { createSlice } from '@reduxjs/toolkit';

let toastTimer = null;

const initialState = {
  message: '',
  visible: false,
};

export const toastSlice = createSlice({
  name: 'toast',
  initialState,
  reducers: {
    showToastAction: (state, action) => {
      state.message = action.payload;
      state.visible = true;
    },
    hideToastAction: (state) => {
      state.visible = false;
    },
  },
});

export const { showToastAction, hideToastAction } = toastSlice.actions;

// Thunk pour déclencher l'affichage avec disparition automatique après 2.6s
export const triggerToast = (message) => (dispatch) => {
  if (toastTimer) clearTimeout(toastTimer);
  dispatch(showToastAction(message));
  toastTimer = setTimeout(() => {
    dispatch(hideToastAction());
  }, 2600);
};

// Selectors
export const selectToast = (state) => state.toast;

export default toastSlice.reducer;
