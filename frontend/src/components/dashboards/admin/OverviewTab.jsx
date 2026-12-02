import React from 'react';
import KpiCard from '../common/KpiCard';

export const AdminOverviewTab = ({
  stats = {},
  recentBookings = [],
}) => {
  const gmv = stats.gmv || stats.total_volume || 0;
  const netCommission = stats.net_commission || Math.round(gmv * 0.08);
  const totalBookings = stats.total_bookings || stats.bookings_count || 0;
  const totalUsers = stats.total_users || stats.users_count || 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Volume d'Affaires Global (GMV)"
          value={gmv.toLocaleString()}
          unit="MAD"
          color="blue"
          change={18.4}
          isPositive={true}
          subtitle="Transactions Immo + Auto"
        />
        <KpiCard
          title="Commission Nette Tiki (8%)"
          value={netCommission.toLocaleString()}
          unit="MAD"
          color="emerald"
          change={18.4}
          isPositive={true}
          subtitle="Marge brute plateforme"
        />
        <KpiCard
          title="Réservations Réelles"
          value={totalBookings}
          unit="totales"
          color="purple"
          subtitle="Persistées en table bookings"
        />
        <KpiCard
          title="Membres Enregistrés"
          value={totalUsers}
          unit="utilisateurs"
          color="amber"
          subtitle="Voyageurs, Hôtes et Loueurs"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">
          Flux de Transactions en Temps Réel (MySQL tiki_ma)
        </h3>

        {recentBookings.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Aucune transaction récente enregistrée.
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
                      {b.property_name || b.car_name || 'Prestation Tiki'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Client : {b.first_name || b.client_name || 'Voyageur'} → Fournisseur : {b.host_name || 'Hôte'}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-bold text-xs text-slate-900 dark:text-white">
                    {b.total_price} MAD
                  </p>
                  <p className="text-[11px] text-emerald-600 font-semibold">
                    + {Math.round((b.total_price || 0) * 0.08)} MAD (8%)
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOverviewTab;
