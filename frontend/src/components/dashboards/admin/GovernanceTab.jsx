import React from 'react';

export const GovernanceTab = ({
  users = [],
  onToggleUserStatus,
  onUpdateRole,
  onToggleMaintenance,
  isMaintenance = false,
}) => {
  return (
    <div className="space-y-6">
      {/* Contrôles d'urgence / Maintenance */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-900/40 p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              Contrôles Critiques de Gouvernance Plateforme
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Actions directes sur la disponibilité de la plateforme et l'audit de sécurité
            </p>
          </div>
          {onToggleMaintenance && (
            <button
              onClick={() => onToggleMaintenance(!isMaintenance)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                isMaintenance
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-rose-600 hover:bg-rose-700 text-white'
              }`}
            >
              {isMaintenance ? 'Désactiver Maintenance' : 'Activer Mode Maintenance'}
            </button>
          )}
        </div>
      </div>

      {/* Table des Utilisateurs & Rôles */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200/80 dark:border-slate-800">
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">
            Utilisateurs & Permissions Système
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Utilisateur</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Rôle</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                    {u.name}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                    {u.email}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.status === 'banned'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {u.status || 'Actif'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {onToggleUserStatus && (
                      <button
                        onClick={() => onToggleUserStatus(u.id)}
                        className="px-2.5 py-1 text-slate-500 hover:text-rose-600 font-medium"
                      >
                        {u.status === 'banned' ? 'Débannir' : 'Suspendre'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GovernanceTab;
