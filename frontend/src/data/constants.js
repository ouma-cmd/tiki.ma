export const AMENITIES = [
  'Piscine',
  'Climatisation',
  'Wifi inclus',
  'Parking privé',
  'Terrasse',
  'Hammam',
];

export const CITY_COORDS = {
  Marrakech: [31.63, -8.0],
  Casablanca: [33.57, -7.59],
  Fès: [34.03, -5.0],
  Agadir: [30.43, -9.6],
  Essaouira: [31.51, -9.77],
  Chefchaouen: [35.17, -5.27],
  Tanger: [35.77, -5.8],
  Rabat: [34.0209, -6.8416],
  Taghazout: [30.5426, -9.7088],
  Ouarzazate: [30.9189, -6.8934],
  Dakhla: [23.7136, -15.9355],
};

export const CITY_LISTINGS_COUNT = {
  Marrakech: 842,
  Casablanca: 634,
  Fès: 412,
  Agadir: 380,
  Essaouira: 198,
  Chefchaouen: 156,
  Tanger: 145,
};

export const PROPERTY_TYPE_COLORS = {
  Riad: { bg1: '#e9b27f', bg2: '#c0663a', icon: 'riad' },
  Villa: { bg1: '#7cc79a', bg2: '#2f8a56', icon: 'villa' },
  Appartement: { bg1: '#8bb4ec', bg2: '#3f6fc4', icon: 'build' },
};

export const TAG_STATUS_COLORS = {
  Confirmé: 'g',
  Actif: 'g',
  Disponible: 'g',
  Terminé: 'g',
  Planifié: 'g',
  Payé: 'g',
  'En attente': 'a',
  'En cours': 'a',
  'En mission': 'a',
  Maintenance: 'a',
  'À faire': 'a',
  Remboursé: 'a',
  Annulé: 'rd',
  Inactif: 'rd',
  Congé: 'rd',
};

export const ROLE_NAMES = {
  user: 'Espace voyageur',
  immo: 'Conciergerie immobilière',
  auto: 'Conciergerie automobile',
};

export const INFO_MODAL_DATA = {
  cgu: {
    title: 'Conditions générales d’utilisation',
    text: 'Les présentes conditions encadrent l’usage de tiki.ma : réservation de logements, location de véhicules et services associés. Les annulations, paiements et responsabilités sont détaillés lors de chaque réservation. Version complète disponible sur demande à hello@tiki.ma.',
  },
  priv: {
    title: 'Politique de confidentialité',
    text: 'Vos données sont utilisées uniquement pour gérer vos réservations et sécuriser votre compte. Elles ne sont jamais revendues. Vous pouvez demander l’accès, la rectification ou la suppression de vos données à hello@tiki.ma.',
  },
  about: {
    title: 'À propos de tiki.ma',
    text: 'tiki.ma réunit auto, immobilier et services : logements authentiques, véhicules premium, chauffeurs et transferts aéroport, avec une équipe basée à Casablanca.',
  },
  help: {
    title: 'Centre d’aide',
    text: 'Une question sur une réservation, un paiement ou une annonce ? Écrivez-nous depuis la page Contact ou appelez le +212 522 000 000, 7j/7.',
  },
};

export { fmt } from '../utils/formatters';
