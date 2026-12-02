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
    const client = `${b.first_name || ''} ${b.last_name || ''} ${b.client_name || ''} ${b.user?.name || ''}`.toLowerCase();
    const car = (b.car_name || b.car?.name || `${b.car?.brand || ''} ${b.car?.model || ''}`).toLowerCase();
    return ref.includes(q) || client.includes(q) || car.includes(q);
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending_host':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/50">
            En attente validation
          </span>
        );
      case 'confirmed':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50">
            Confirmée (Séquestre)
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/50">
            Refusée
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400">
            Annulée
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
            Clôturée
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {status}
          </span>
        );
    }
  };

  return (
    <DataTableWrapper
      title="Réservations Flotte Auto"
      subtitle="Suivi des demandes en attente, locations en cours et règlements"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par référence, voyageur, modèle..."
      dataCount={filteredBookings.length}
      isLoading={isLoading}
      emptyMessage="Aucune réservation enregistrée."
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Réf.</th>
            <th className="py-3 px-4">Voyageur</th>
            <th className="py-3 px-4">Véhicule</th>
            <th className="py-3 px-4">Dates & Prise en charge</th>
            <th className="py-3 px-4">Montant Total</th>
            <th className="py-3 px-4">Statut</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filteredBookings.map((b) => {
            const isPending = b.status === 'pending_host';
            const clientDisplayName =
              b.client_name ||
              trimName(b.first_name, b.last_name) ||
              b.user?.name ||
              'Voyageur Tiki';
            const carTitle =
              b.car_name ||
              (b.car ? `${b.car.brand} ${b.car.model}` : 'Véhicule Flotte');

            return (
              <tr
                key={b.id || b.reference}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {b.reference}
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {clientDisplayName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {b.phone || b.user?.phone || 'Sans téléphone'}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {carTitle}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">
                    {b.car?.plate || b.plate || 'Matricule auto'}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    {b.arrival_date || b.start_date || '—'} →{' '}
                    {b.departure_date || b.end_date || '—'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate max-w-xs">
                    📍 {b.pickup_location || 'Aéroport Marrakech Menara'}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {b.total_price || b.total_amount || 0} MAD
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Net: {roundTo2((b.total_price || 0) * 0.92)} MAD
                  </p>
                </td>
                <td className="py-3 px-4">{getStatusBadge(b.status)}</td>
                <td className="py-3 px-4 text-right">
                  {isPending ? (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onAcceptBooking && onAcceptBooking(b.reference || b.id)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs transition-colors shadow-sm"
                      >
                        ✓ Accepter
                      </button>
                      <button
                        onClick={() => onRejectBooking && onRejectBooking(b.reference || b.id)}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg font-semibold text-xs transition-colors"
                      >
                        ✕ Refuser
                      </button>
                    </div>
                  ) : b.status === 'confirmed' ? (
                    <button
                      onClick={() => onCancelBooking && onCancelBooking(b.reference || b.id)}
                      className="px-2.5 py-1 text-slate-500 hover:text-rose-600 text-xs font-medium"
                    >
                      Annuler
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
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

function trimName(f, l) {
  const full = `${f || ''} ${l || ''}`.trim();
  return full || null;
}

function roundTo2(n) {
  return Math.round(n * 100) / 100;
}

export default BookingsTab;
