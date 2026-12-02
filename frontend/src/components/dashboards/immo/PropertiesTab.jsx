import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const PropertiesTab = ({
  properties = [],
  searchQuery = '',
  onSearchChange,
  onAddProperty,
  onEditProperty,
  onToggleStatus,
  onDeleteProperty,
  isLoading = false,
}) => {
  const filteredProperties = properties.filter((p) => {
    const q = searchQuery.toLowerCase();
    const name = (p.title || p.name || '').toLowerCase();
    const city = (p.city || '').toLowerCase();
    const type = (p.type || '').toLowerCase();
    return name.includes(q) || city.includes(q) || type.includes(q);
  });

  return (
    <DataTableWrapper
      title="Hébergements & Biens Immobiliers"
      subtitle="Gestion de vos Riads, Villas et Appartements sur Tiki.ma"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par nom, ville, type..."
      dataCount={filteredProperties.length}
      isLoading={isLoading}
      emptyMessage="Aucun hébergement trouvé."
      actions={
        onAddProperty && (
          <button
            onClick={onAddProperty}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
          >
            <span>+</span> Ajouter un logement
          </button>
        )
      }
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Logement</th>
            <th className="py-3 px-4">Type & Ville</th>
            <th className="py-3 px-4">Capacité</th>
            <th className="py-3 px-4">Tarif / Nuit</th>
            <th className="py-3 px-4">Statut</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filteredProperties.map((p) => {
            const isAvail = p.status === 'Disponible' || p.status === 'disponible' || p.is_active;
            return (
              <tr
                key={p.id}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        p.image ||
                        (Array.isArray(p.gallery) ? p.gallery[0] : null) ||
                        'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=200'
                      }
                      alt={p.title || p.name}
                      className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                    />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {p.title || p.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        ⭐ {p.rating || '4.95'} ({p.reviewsCount || 0} avis)
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {p.type || 'Riad'}
                  </p>
                  <p className="text-[11px] text-slate-400">📍 {p.city || 'Marrakech'}</p>
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                  {p.bedrooms || 3} ch. · {p.guests || p.max_guests || 6} pers.
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {p.price || 1500} MAD
                </td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => onToggleStatus && onToggleStatus(p.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                      isAvail
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isAvail ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    {isAvail ? 'Actif' : 'Désactivé'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {onEditProperty && (
                      <button
                        onClick={() => onEditProperty(p)}
                        className="px-2.5 py-1 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 rounded-lg transition-colors font-medium"
                      >
                        Modifier
                      </button>
                    )}
                    {onDeleteProperty && (
                      <button
                        onClick={() => onDeleteProperty(p.id)}
                        className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors font-medium"
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DataTableWrapper>
  );
};

export default PropertiesTab;
