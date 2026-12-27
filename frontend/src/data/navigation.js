/**
 * Configuration centralisée de la navigation principale Tiki.ma.
 * Pour intégrer les icônes SVG officielles, déposer les fichiers correspondants
 * dans `frontend/public/icons/` (ex: nav-all.svg, nav-home.svg, nav-car.svg, nav-service.svg).
 */
export const MAIN_NAV_ITEMS = [
  {
    key: 'all',
    to: '/',
    icon: 'globe',
    assetSrc: '/icons/nav-all.svg',
    label: 'Tout voir',
    end: true,
  },
  {
    key: 'properties',
    to: '/search',
    icon: 'home',
    assetSrc: '/icons/nav-home.svg',
    label: 'Logements',
    end: false,
  },
  {
    key: 'cars',
    to: '/cars',
    icon: 'car',
    assetSrc: '/icons/nav-car.svg',
    label: 'Voitures',
    end: false,
  },
  {
    key: 'services',
    to: '/services',
    icon: 'bell',
    assetSrc: '/icons/nav-service.svg',
    label: 'Services',
    end: false,
  },
];
