/**
 * Configuration centralisée de la navigation principale Tiki.ma.
 * Visuels 3D stockés dans `frontend/public/images/categories/`.
 */
export const MAIN_NAV_ITEMS = [
  {
    key: 'all',
    to: '/',
    icon: 'globe',
    assetSrc: '/images/categories/tout-voir.jpg',
    subtitle: 'Explorer tout le Maroc',
    label: 'Tout voir',
    end: true,
  },
  {
    key: 'properties',
    to: '/search',
    icon: 'home',
    assetSrc: '/images/categories/logements.jpg',
    subtitle: 'Riads, villas & studios',
    label: 'Logements',
    end: false,
  },
  {
    key: 'cars',
    to: '/cars',
    icon: 'car',
    assetSrc: '/images/categories/voitures.jpg',
    subtitle: 'Citadines, SUV & berlines',
    label: 'Voitures',
    end: false,
  },
  {
    key: 'services',
    to: '/services',
    icon: 'bell',
    assetSrc: '/images/categories/services.jpg',
    subtitle: 'Chauffeur privé & conciergerie',
    label: 'Services',
    end: false,
  },
];
