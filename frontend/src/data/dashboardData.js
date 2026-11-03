export const DASHBOARD_SIDEBAR = [
  { type: 'header', label: 'Général' },
  { id: 'ov', icon: 'grid', label: 'Vue d’ensemble' },
  { id: 'props', icon: 'home', label: 'Mes biens' },
  { id: 'cars', icon: 'car', label: 'Mes véhicules' },
  { type: 'header', label: 'Gestion' },
  { id: 'res', icon: 'cal', label: 'Réservations' },
  { id: 'msg', icon: 'chat', label: 'Messages (3)' },
  { id: 'fin', icon: 'wallet', label: 'Finances' },
  { id: 'rev', icon: 'star', label: 'Avis' },
  { type: 'header', label: 'Analytics' },
  { id: 'stats', icon: 'chart', label: 'Statistiques' },
  { id: 'settings', icon: 'gear', label: 'Paramètres' },
];

export const DASHBOARD_METRICS = [
  {
    icon: 'wallet',
    value: '12 480',
    label: 'Revenus (MAD)',
    change: '▲ +18% vs septembre',
    trend: 'pos',
  },
  {
    icon: 'cal',
    value: '24',
    label: 'Réservations actives',
    change: '▲ 6 nouvelles',
    trend: 'pos',
  },
  {
    icon: 'star',
    value: '4,97',
    label: 'Note moyenne',
    change: '▲ Statut Superhôte',
    trend: 'pos',
  },
  {
    icon: 'chart',
    value: '92%',
    label: 'Taux d’occupation',
    change: '▼ -3% ce mois',
    trend: 'neg',
  },
];

export const RECENT_RESERVATIONS = [
  {
    id: 1,
    item: 'Riad Anour',
    guest: 'Sophie Martin',
    dates: '15–20 août',
    amount: '7 260 MAD',
    status: 'Confirmé',
    statusTag: 'g',
  },
  {
    id: 2,
    item: 'Villa Palmeraie',
    guest: 'Ahmed Berrada',
    dates: '22–28 août',
    amount: '16 800 MAD',
    status: 'Confirmé',
    statusTag: 'g',
  },
  {
    id: 3,
    item: 'Mercedes S',
    guest: 'Carlos Diaz',
    dates: '18–22 août',
    amount: '9 600 MAD',
    status: 'En attente',
    statusTag: 'a',
  },
  {
    id: 4,
    item: 'Penthouse Lusail',
    guest: 'Maria Fernandez',
    dates: '10–15 sept.',
    amount: '4 750 MAD',
    status: 'Confirmé',
    statusTag: 'g',
  },
  {
    id: 5,
    item: 'Duster 4×4',
    guest: 'Jean Dupont',
    dates: '5–8 août',
    amount: '1 050 MAD',
    status: 'Annulé',
    statusTag: 'rd',
  },
];

export const TOP_PERFORMERS = [
  { rank: '#1', name: 'Riad Anour', percent: 95, score: '4 200' },
  { rank: '#2', name: 'Villa Palmeraie', percent: 80, score: '3 360' },
  { rank: '#3', name: 'Penthouse Lusail', percent: 55, score: '2 850' },
  { rank: '#4', name: 'Mercedes S', percent: 40, score: '2 070' },
];
