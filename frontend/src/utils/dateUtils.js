/**
 * Date Utilities for Tiki.ma (Agenda, DatePickers, and Booking calculations)
 */

/**
 * Calculates number of days / nights between two ISO date strings (YYYY-MM-DD)
 * @param {string} startDate
 * @param {string} endDate
 * @param {number} fallback
 * @returns {number}
 */
export const calculateDaysBetween = (startDate, endDate, fallback = 1) => {
  if (!startDate || !endDate) return fallback;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff || fallback);
};

/**
 * Formats YYYY-MM-DD to French display format DD/MM/YYYY
 * @param {string} val - YYYY-MM-DD
 * @returns {string} - DD/MM/YYYY
 */
export const formatDisplayDate = (val) => {
  if (!val) return '';
  const parts = val.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(val + 'T00:00:00');
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString('fr-FR');
};

/**
 * Formats date into readable French string (e.g. "13 nov. 2026")
 * @param {string} val - YYYY-MM-DD
 * @returns {string}
 */
export const formatFrenchDate = (val) => {
  if (!val) return '';
  const d = new Date(val + 'T00:00:00');
  if (isNaN(d.getTime())) return val;
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * Returns today's date in YYYY-MM-DD format
 * @returns {string}
 */
export const getTodayISO = () => new Date().toISOString().split('T')[0];
