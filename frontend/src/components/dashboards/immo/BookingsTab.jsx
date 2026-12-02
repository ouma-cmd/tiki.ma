import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const BookingsTab = ({
  bookings = [],
  searchQuery = '',
  onSearchChange,
  onAcceptBooking,
  onRejectBooking,
  onCancelBooking,
  isLoading = false,
}) => {
  const filteredBookings = bookings.filter((b) => {
    const q = searchQuery.toLowerCase();
    const ref = (b.reference || '').toLowerCase();
    const client = `${b.first_name || ''} ${b.last_name || ''} ${b.user?.name || ''}`.toLowerCase();
    const prop = (b.property_name || b.property?.title || '').toLowerCase();
    return ref.includes(q) || client.includes(q) || prop.includes(q);
  });

  return (
    <DataTableWrapper
      title="Réservations Immobilières"
      subtitle="Gestion des séjours réservés par les voyageurs et encaissements CMI"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par référence, voyageur, logement..."
      dataCount={filteredBookings.length}
      isLoading={isLoading}
      emptyMessage="Aucune réservation enregistrée."
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Réf.</th>
            <th className="py-3 px-4">Voyageur</th>
            <th className="py-3 px-4">Logement</th>
            <th className="py-3 px-4">Dates</th>
            <th className="py-3 px-4">Montant Total</th>
            <th className="py-3 px-4">Statut</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filteredBookings.map((b) => {
            const isPending = b.status === 'pending_host';
            const clientName = `${b.first_name || ''} ${b.last_name || ''}`.trim() || b.user?.name || 'Voyageur Tiki';

            return (
              <tr
                key={b.id || b.reference}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {b.reference}
                </td>
                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                  {clientName}
                </td>
                <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
                  {b.property_name || b.property?.title || 'Logement'}
                </td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                  {b.arrival_date} → {b.departure_date} ({b.nights || 1} n.)
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {b.total_price || b.total_amount} MAD
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      isPending
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        : b.status === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {isPending ? 'En attente' : b.status === 'confirmed' ? 'Confirmée' : b.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {isPending ? (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onAcceptBooking && onAcceptBooking(b.reference)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs transition-colors"
                      >
                        ✓ Accepter
                      </button>
                      <button
                        onClick={() => onRejectBooking && onRejectBooking(b.reference)}
                        className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-semibold text-xs transition-colors"
                      >
                        ✕ Refuser
                      </button>
                    </div>
                  ) : b.status === 'confirmed' ? (
                    <button
                      onClick={() => onCancelBooking && onCancelBooking(b.reference)}
                      className="px-2.5 py-1 text-slate-500 hover:text-rose-600 text-xs font-medium"
                    >
                      Annuler
                    </button>
                  ) : (
                    <span className="text-slate-400">—</span>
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

export default BookingsTab;
