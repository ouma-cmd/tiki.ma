import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const HandoversTab = ({
  handovers = [],
  inspections = [],
  searchQuery = '',
  onSearchChange,
  onNewHandover,
  isLoading = false,
}) => {
  return (
    <div className="space-y-6">
      <DataTableWrapper
        title="Remises de Clés & Départs"
        subtitle="Suivi des protocoles de remise en main propre et blocage caution CMI"
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        searchPlaceholder="Rechercher remise par client, véhicule..."
        dataCount={handovers.length}
        isLoading={isLoading}
        emptyMessage="Aucune remise de clés enregistrée."
        actions={
          onNewHandover && (
            <button
              onClick={onNewHandover}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
            >
              + Nouvelle remise
            </button>
          )
        }
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Véhicule</th>
              <th className="py-3 px-4">Client</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Lieu</th>
              <th className="py-3 px-4">Date / Heure</th>
              <th className="py-3 px-4">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {handovers.map((h, i) => (
              <tr key={h.id || i} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                  {h.vehicle_title || h.car_title || 'Véhicule'}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                  {h.client_name || 'Voyageur'}
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    {h.type === 'retour' ? 'Restitution' : 'Prise en charge'}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                  {h.location || 'Aéroport Marrakech'}
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                  {h.handover_date || h.created_at || '—'}
                </td>
                <td className="py-3 px-4">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                    {h.status || 'Validé'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableWrapper>
    </div>
  );
};

export default HandoversTab;
