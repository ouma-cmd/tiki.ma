/**
 * Safe LocalStorage helpers with JSON serialization and fallback
 */

export const getStorage = (key, fallback = null) => {
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (err) {
    console.warn(`[storage] Error reading key "${key}"`, err);
    return fallback;
  }
};

export const setStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[storage] Error saving key "${key}"`, err);
  }
};

export const removeStorage = (key) => {
  try {
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[storage] Error removing key "${key}"`, err);
  }
};
