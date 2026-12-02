import React from 'react';
import KpiCard from '../common/KpiCard';

export const OverviewTab = ({
  stats = {},
  recentBookings = [],
  onAcceptBooking,
  onRejectBooking,
}) => {
  const totalVehicles = stats.total_vehicles || stats.vehicles_count || 0;
  const activeRentals = stats.active_rentals || stats.rentals_count || 0;
  const pendingRequests = stats.pending_requests || stats.pending_count || 0;
  const totalRevenue = stats.total_revenue || stats.monthly_revenue || 0;

  return (
    <div className="space-y-6">
      {/* 4 Cartes KPIs Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Parc Total"
          value={totalVehicles}
          unit="véhicules"
          color="blue"
          subtitle="Flotte enregistrée en base"
        />
        <KpiCard
          title="Locations Actives"
          value={activeRentals}
          unit="en cours"
          color="emerald"
          change={12}
          isPositive={true}
          subtitle="Véhicules sur la route"
        />
        <KpiCard
          title="Demandes en Attente"
          value={pendingRequests}
          unit="à traiter"
          color="amber"
          subtitle="Délai contractuel 24h"
        />
        <KpiCard
          title="Revenu Net (92%)"
          value={totalRevenue.toLocaleString()}
          unit="MAD"
          color="purple"
          change={8.5}
          isPositive={true}
          subtitle="Séquestre CMI débloqué"
        />
      </div>

      {/* Activité récente / Dernières demandes */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Dernières Demandes de Location reçues
          </h3>
          <span className="text-xs text-slate-400">Temps Réel MySQL</span>
        </div>

        {recentBookings.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Aucune demande récente à afficher.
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
                      {b.car_name || (b.car ? `${b.car.brand} ${b.car.model}` : 'Véhicule')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {b.client_name || b.first_name || 'Voyageur'} · {b.arrival_date} → {b.departure_date}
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
