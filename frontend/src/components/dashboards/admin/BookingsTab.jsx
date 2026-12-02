import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const AdminBookingsTab = ({
  bookings = [],
  searchQuery = '',
  onSearchChange,
  onForceValidate,
  onReleaseEscrow,
  onRefund,
  isLoading = false,
}) => {
  const filtered = bookings.filter((b) => {
    const q = searchQuery.toLowerCase();
    const ref = (b.reference || '').toLowerCase();
    const client = (b.client_name || `${b.first_name || ''} ${b.last_name || ''}` || '').toLowerCase();
    const host = (b.host_name || b.host?.name || '').toLowerCase();
    const item = (b.item_title || b.property_name || b.car_name || '').toLowerCase();
    return ref.includes(q) || client.includes(q) || host.includes(q) || item.includes(q);
  });

  return (
    <DataTableWrapper
      title="Séquestre CMI & Toutes Réservations"
      subtitle="Supervision centrale des flux financiers, commissions Tiki (8%) et séquestres"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par référence, client, hôte, bien..."
      dataCount={filtered.length}
      isLoading={isLoading}
      emptyMessage="Aucune réservation enregistrée sur la plateforme."
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Réf.</th>
            <th className="py-3 px-4">Catégorie</th>
            <th className="py-3 px-4">Client / Hôte</th>
            <th className="py-3 px-4">Montant Total</th>
            <th className="py-3 px-4">Com. Tiki (8%)</th>
            <th className="py-3 px-4">Net Hôte (92%)</th>
            <th className="py-3 px-4">Séquestre</th>
            <th className="py-3 px-4 text-right">Actions Admin</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filtered.map((b) => {
            const isCar = Boolean(b.car_id || b.category === 'Véhicule');
            const gross = b.total_price || b.gross_amount || 0;
            const comm = b.commission_tiki || Math.round(gross * 0.08);
            const payout = b.net_host_payout || Math.round(gross * 0.92);

            return (
              <tr
                key={b.id || b.reference}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                  {b.reference}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      isCar
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                        : 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                    }`}
                  >
                    {isCar ? 'Automobile' : 'Immobilier'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {b.client_name || b.first_name || 'Voyageur'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    → {b.host_name || 'Fournisseur Hôte'}
                  </p>
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {gross} MAD
                </td>
                <td className="py-3 px-4 font-semibold text-emerald-600">
                  {comm} MAD
                </td>
                <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                  {payout} MAD
                </td>
                <td className="py-3 px-4">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                    {b.escrow_status || (b.status === 'confirmed' ? 'Bloqué Séquestre CMI' : b.status)}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {onReleaseEscrow && (
                      <button
                        onClick={() => onReleaseEscrow(b.id || b.reference)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-medium transition-colors"
                      >
                        Libérer
                      </button>
                    )}
                    {onRefund && (
                      <button
                        onClick={() => onRefund(b.id || b.reference)}
                        className="px-2.5 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded text-[11px] font-medium transition-colors"
                      >
                        Litige/Remb.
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

export default AdminBookingsTab;
