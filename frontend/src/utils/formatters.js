/**
 * Formatting Utilities for Tiki.ma
 */

/**
 * Format number to Moroccan Dirham (MAD) with non-breaking spaces
 * @param {number} n - Amount in MAD
 * @returns {string} Formatted string, e.g. "1 200"
 */
export const fmt = (n) =>
  Math.round(n || 0)
    .toLocaleString('fr-FR')
    .replace(/\u202f/g, ' ');

/**
 * Format rating to French locale decimal with comma
 * @param {number} rating - e.g. 4.95
 * @returns {string} e.g. "4,95"
 */
export const formatRating = (rating) =>
  String(rating || 0).replace('.', ',');

/**
 * Format currency with suffix
 * @param {number} amount
 * @returns {string} e.g. "1 200 MAD"
 */
export const formatMAD = (amount) => `${fmt(amount)} MAD`;
