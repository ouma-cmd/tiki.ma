/**
 * Extrait un message d'erreur lisible depuis une réponse Axios ou une exception JS.
 */
export function extractApiError(err, fallback = 'Une erreur est survenue. Veuillez réessayer.') {
  if (!err) return fallback;
  const data = err?.response?.data;
  if (data) {
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message.trim();
    }
    if (data.errors && typeof data.errors === 'object') {
      const firstKey = Object.keys(data.errors)[0];
      const firstVal = data.errors[firstKey];
      if (Array.isArray(firstVal) && firstVal[0]) return String(firstVal[0]);
      if (typeof firstVal === 'string') return firstVal;
    }
  }
  if (typeof err?.message === 'string' && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}
