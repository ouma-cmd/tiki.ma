import React from 'react';
import KpiCard from '../common/KpiCard';

export const OverviewTab = ({
  stats = {},
  recentBookings = [],
  onAcceptBooking,
  onRejectBooking,
}) => {
  const totalProperties = stats.total_properties || stats.properties_count || 0;
  const activeBookings = stats.active_bookings || stats.confirmed_count || 0;
  const pendingRequests = stats.pending_requests || stats.pending_count || 0;
  const netRevenue = stats.net_revenue || stats.total_earnings || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Logements Actifs"
          value={totalProperties}
          unit="biens"
          color="blue"
          subtitle="Riads et villas en gestion"
        />
        <KpiCard
          title="Séjours Confirmés"
          value={activeBookings}
          unit="réservations"
          color="emerald"
          change={15}
          isPositive={true}
          subtitle="Taux d'occupation 84%"
        />
        <KpiCard
          title="En Attente"
          value={pendingRequests}
          unit="demandes"
          color="amber"
          subtitle="À valider sous 24h"
        />
        <KpiCard
          title="Revenu Net Hôte"
          value={netRevenue.toLocaleString()}
          unit="MAD"
          color="purple"
          change={11.2}
          isPositive={true}
          subtitle="Part 92% reversée"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">
          Dernières Réservations Immobilières
        </h3>

        {recentBookings.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Aucune réservation récente à afficher.
          </p>
        ) : (
          <div className="space-y-3">
            {recentBookings.slice(0, 5).map((b) => (
              <div
                key={b.id || b.reference}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {b.reference}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {b.property_name || 'Hébergement'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {b.first_name || 'Voyageur'} · {b.arrival_date} → {b.departure_date}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">
                    {b.total_price} MAD
                  </span>
                  {b.status === 'pending_host' && onAcceptBooking && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onAcceptBooking(b.reference)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors"
                      >
                        ✓
                      </button>
                      <button
                        onClick={() => onRejectBooking && onRejectBooking(b.reference)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-md transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OverviewTab;
