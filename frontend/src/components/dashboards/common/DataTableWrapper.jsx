import React from 'react';

/**
 * Enveloppe de tableau moderne avec recherche, filtres et pagination fluide
 */
export const DataTableWrapper = ({
  title,
  subtitle,
  actions = null,
  searchQuery = '',
  onSearchChange = null,
  searchPlaceholder = 'Rechercher...',
  isLoading = false,
  emptyMessage = 'Aucune donnée disponible.',
  dataCount = 0,
  children,
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
      {(title || onSearchChange || actions) && (
        <div className="p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            {title && (
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {title}
                {dataCount > 0 && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {dataCount}
                  </span>
                )}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {onSearchChange && (
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-48 sm:w-64 pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
                <svg
                  className="w-4 h-4 absolute left-2.5 top-2 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            )}
            {actions}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-blue-500 border-t-transparent" />
          <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Chargement en direct depuis la base de données...
          </p>
        </div>
      ) : dataCount === 0 ? (
        <div className="py-16 text-center text-slate-500 dark:text-slate-400">
          <p className="text-sm font-medium">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}
    </div>
  );
};

export default DataTableWrapper;
