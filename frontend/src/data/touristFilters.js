/**
 * Filtres thématiques pour lieux connus et touristiques (Maroc)
 * Icônes line-art minimalistes harmonisées avec la charte Tiki.ma.
 */
export const TOURIST_PLACE_FILTERS = [
  { id: 'all', label: 'Tous les lieux', icon: 'coucher-soleil', keywords: [] },
  { id: 'mer', label: 'Mer & Natation', icon: 'mer', keywords: ['mer', 'corniche', 'baie', 'marina', 'piscine', 'natation', 'océan'] },
  { id: 'plage', label: 'Plage', icon: 'plage', keywords: ['plage', 'bord de mer', 'malabata', 'agadir', 'essaouira', 'ain diab'] },
  { id: 'desert', label: 'Désert', icon: 'desert', keywords: ['désert', 'desert', 'merzouga', 'zagora', 'sahara', 'chameau'] },
  { id: 'dunes', label: 'Dunes', icon: 'dunes', keywords: ['dune', 'dunes', 'erg', 'chebbi', 'chigaga'] },
  { id: 'oasis', label: 'Oasis', icon: 'oasis', keywords: ['oasis', 'palmeraie', 'palmier', 'skoura', 'tinghir'] },
  { id: 'bivouac', label: 'Bivouac', icon: 'bivouac', keywords: ['bivouac', 'camp', 'tente', 'nuit', 'étoiles'] },
  { id: 'kasbah', label: 'Kasbah & Médina', icon: 'kasbah', keywords: ['kasbah', 'médina', 'medina', 'riad', 'ait benhaddou', 'ouarzazate'] },
  { id: 'montagne', label: 'Montagne', icon: 'montagne', keywords: ['montagne', 'atlas', 'toubkal', 'imlil', 'rif', 'chefchaouen'] },
  { id: 'canyon', label: 'Canyon & Gorges', icon: 'canyon', keywords: ['canyon', 'gorge', 'todra', 'dadès', 'dades'] },
  { id: 'cascade', label: 'Cascade', icon: 'cascade', keywords: ['cascade', 'ouzoud', 'ourika', 'akchour', 'chute'] },
  { id: 'foret', label: 'Forêt', icon: 'foret', keywords: ['forêt', 'foret', 'cèdre', 'ifrane', 'azrou', 'nature'] },
  { id: 'maison', label: 'Maisons & Chalets', icon: 'maison', keywords: ['maison', 'chalet', 'villa', 'gîte', 'dar'] },
  { id: 'phare', label: 'Phare & Cap', icon: 'phare', keywords: ['phare', 'cap spartel', 'cap', 'détroit', 'tanger'] },
  { id: 'voilier', label: 'Voilier & Port', icon: 'voilier', keywords: ['voilier', 'marina', 'port', 'bateau', 'yacht'] },
  { id: 'arche', label: 'Arche & Côte', icon: 'arche', keywords: ['arche', 'legzira', 'falaise', 'côte', 'grottes'] },
  { id: 'vague', label: 'Surf', icon: 'vague', keywords: ['surf', 'taghazout', 'imsouane', 'vague', 'sidi kaouki'] },
  { id: 'kitesurf', label: 'Kitesurf', icon: 'kitesurf', keywords: ['kitesurf', 'kite', 'dakhla', 'lagune'] },
  { id: 'flamant', label: 'Lagune', icon: 'flamant', keywords: ['lagune', 'flamant', 'oualidia', 'moulay bousselham', 'dakhla'] },
  { id: 'montgolfiere', label: 'Montgolfière', icon: 'montgolfiere', keywords: ['montgolfière', 'agafay', 'palmeraie', 'marrakech'] },
  { id: 'cactus', label: 'Aride & Cactus', icon: 'cactus', keywords: ['cactus', 'agafay', 'anti-atlas', 'taroudant'] },
  { id: 'arbre', label: 'Arganeraie', icon: 'arbre', keywords: ['arbre', 'argan', 'essaouira', 'sous'] },
  { id: 'telepherique', label: 'Téléphérique', icon: 'telepherique', keywords: ['téléphérique', 'oukaimeden', 'agadir oufella', 'vue'] },
  { id: 'coucher-soleil', label: 'Coucher de soleil', icon: 'coucher-soleil', keywords: ['soleil', 'sunset', 'panoramique', 'terrasse', 'vue mer'] },
];

export function matchesTouristFilter(item, filterId) {
  if (!filterId || filterId === 'all') return true;
  const def = TOURIST_PLACE_FILTERS.find((f) => f.id === filterId);
  if (!def || !def.keywords.length) return true;

  const haystack = [
    item?.title,
    item?.name,
    item?.description,
    item?.city,
    item?.neighborhood,
    item?.district,
    item?.type,
    ...(Array.isArray(item?.amenities) ? item.amenities : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return def.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
}
