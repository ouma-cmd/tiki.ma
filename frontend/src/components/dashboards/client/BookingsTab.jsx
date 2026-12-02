import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const ClientBookingsTab = ({
  bookings = [],
  searchQuery = '',
  onSearchChange,
  onCancelBooking,
  isLoading = false,
}) => {
  const filtered = bookings.filter((b) => {
    const q = searchQuery.toLowerCase();
    const ref = (b.reference || '').toLowerCase();
    const title = (b.property_name || b.car_name || b.property?.title || `${b.car?.brand || ''} ${b.car?.model || ''}`).toLowerCase();
    return ref.includes(q) || title.includes(q);
  });

  return (
    <DataTableWrapper
      title="Mes Réservations"
      subtitle="Historique de vos séjours et locations de véhicules réservés sur Tiki.ma"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par référence, hébergement, véhicule..."
      dataCount={filtered.length}
      isLoading={isLoading}
      emptyMessage="Vous n'avez aucune réservation pour le moment."
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Réf.</th>
            <th className="py-3 px-4">Prestation</th>
            <th className="py-3 px-4">Type</th>
            <th className="py-3 px-4">Dates</th>
            <th className="py-3 px-4">Montant Payé</th>
            <th className="py-3 px-4">Statut</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filtered.map((b) => {
            const isCar = Boolean(b.car_id || b.car_name);
            const title = b.property_name || b.car_name || (b.car ? `${b.car.brand} ${b.car.model}` : 'Séjour Marrakech');

            return (
              <tr
                key={b.id || b.reference}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {b.reference}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                  {title}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                      isCar
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                    }`}
                  >
                    {isCar ? '🚗 Véhicule' : '🏡 Logement'}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                  {b.arrival_date || b.start_date} → {b.departure_date || b.end_date}
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {b.total_price || b.total_amount} MAD
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      b.status === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : b.status === 'pending_host'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {b.status === 'pending_host'
                      ? 'En attente hôte'
                      : b.status === 'confirmed'
                      ? 'Confirmée (CMI)'
                      : b.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {b.status !== 'cancelled' && onCancelBooking && (
                    <button
                      onClick={() => onCancelBooking(b.id || b.reference)}
                      className="px-2.5 py-1 text-slate-500 hover:text-rose-600 text-xs font-medium"
                    >
                      Annuler
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DataTableWrapper>
  );
};

export default ClientBookingsTab;
