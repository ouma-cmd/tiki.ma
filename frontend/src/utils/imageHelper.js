export const DEFAULT_CAR_FALLBACK =
  'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=80';

/**
 * Obtient l'origine du backend Laravel (ex: http://localhost:8000 ou http://127.0.0.1:8000)
 * Aligne automatiquement l'hôte sur celui du navigateur (localhost ou 127.0.0.1) pour éviter tout blocage réseau.
 */
export function getBackendOrigin() {
  const explicitBackend = (import.meta.env.VITE_BACKEND_URL || '').trim();
  if (explicitBackend) {
    return explicitBackend.replace(/\/+$/, '');
  }

  const envApiUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (/^https?:\/\//i.test(envApiUrl)) {
    try {
      return new URL(envApiUrl).origin;
    } catch (e) {
      return envApiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');
    }
  }

  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}

/**
 * Retourne la base URL de l'API (/api ou https://domaine/api).
 */
export function getApiBaseUrl() {
  const envApiUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (envApiUrl) {
    return envApiUrl.replace(/\/+$/, '');
  }
  const origin = getBackendOrigin();
  return origin ? `${origin}/api` : '/api';
}

/**
 * Normalise l'URL d'une image de véhicule pour un affichage garanti sans erreur
 * (résout les chemins relatifs /storage/ en URLs complètes vers le backend,
 * préserve les URLs distantes Unsplash/CDN et les Data URLs Base64).
 */
export function formatCarImageUrl(url, category = 'SUV & 4x4') {
  if (!url || typeof url !== 'string') {
    return DEFAULT_CAR_FALLBACK;
  }

  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') {
    return DEFAULT_CAR_FALLBACK;
  }

  // 1. Data URLs (base64) : renvoyer tel quel pour aperçu direct
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  // 2. Si l'URL contient un chemin de stockage Laravel (/storage/...)
  if (trimmed.includes('/storage/')) {
    const storagePath = trimmed.substring(trimmed.indexOf('/storage/'));
    const backendOrigin = getBackendOrigin();
    return `${backendOrigin}${storagePath}`;
  }

  // 3. URLs distantes valides (Unsplash, CDN, Cloudinary, etc.)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // 4. Chemins relatifs
  if (trimmed.startsWith('/')) {
    const backendOrigin = getBackendOrigin();
    return `${backendOrigin}${trimmed}`;
  }

  return `${getBackendOrigin()}/storage/${trimmed}`;
}

/**
 * Gestionnaire d'erreur d'image universel pour véhicules
 * 1er secours : permuter entre localhost et 127.0.0.1 si échec réseau IPv4/IPv6
 * 2e secours : tenter le chemin proxy Vite relatif
 * 3e secours : basculer sur le fallback CDN haute définition
 */
export function handleCarImageError(e, fallbackCategory = 'SUV & 4x4') {
  const img = e.currentTarget;
  if (!img) return;
  const currentSrc = img.src || '';

  // 1er essai : basculer vers l'hôte alternatif (localhost <-> 127.0.0.1)
  if (!img.dataset.retried && currentSrc.includes('/storage/')) {
    img.dataset.retried = 'alt-host';
    const storagePath = currentSrc.substring(currentSrc.indexOf('/storage/'));
    if (currentSrc.includes('localhost:8000')) {
      img.src = `http://127.0.0.1:8000${storagePath}`;
      return;
    } else if (currentSrc.includes('127.0.0.1:8000')) {
      img.src = `http://localhost:8000${storagePath}`;
      return;
    } else {
      img.src = `${getBackendOrigin()}${storagePath}`;
      return;
    }
  }

  // 2e secours : essayer le chemin proxy relatif si configuré
  if (img.dataset.retried === 'alt-host' && currentSrc.includes('/storage/')) {
    img.dataset.retried = 'relative';
    const storagePath = currentSrc.substring(currentSrc.indexOf('/storage/'));
    img.src = storagePath;
    return;
  }

  img.onerror = null;
  img.src = DEFAULT_CAR_FALLBACK;
}

/**
 * Récupère l'image principale d'un objet véhicule quelconque
 */
export function getCarMainImage(car) {
  if (!car) return DEFAULT_CAR_FALLBACK;

  // 1. Vérifier si photos est un tableau
  if (Array.isArray(car.photos) && car.photos.length > 0) {
    const mainPhoto = car.photos.find((p) => p && (p.is_main || p.isMain)) || car.photos[0];
    const candidate = typeof mainPhoto === 'string' ? mainPhoto : mainPhoto?.url;
    if (candidate) return formatCarImageUrl(candidate, car.category);
  }

  // 2. Vérifier si images est un tableau
  if (Array.isArray(car.images) && car.images.length > 0) {
    const candidate = car.images[0];
    if (candidate) return formatCarImageUrl(candidate, car.category);
  }

  // 3. Vérifier les propriétés directes
  const direct = car.image || car.image_url || car.photo_url || car.photo;
  if (direct) {
    return formatCarImageUrl(direct, car.category);
  }

  return DEFAULT_CAR_FALLBACK;
}

/**
 * Normalise l'URL d'une image de logement (résout /storage/... vers le backend Laravel,
 * préserve les Data URLs et URLs externes, sans jamais écraser une photo valide).
 */
export function formatPropertyImageUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;

  if (trimmed.startsWith('data:image/')) return trimmed;

  if (trimmed.includes('/storage/')) {
    const storagePath = trimmed.substring(trimmed.indexOf('/storage/'));
    return `${getBackendOrigin()}${storagePath}`;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return `${getBackendOrigin()}${trimmed}`;
  }

  return `${getBackendOrigin()}/storage/${trimmed}`;
}
