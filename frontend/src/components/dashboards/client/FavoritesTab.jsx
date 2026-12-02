import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';

export const FavoritesTab = ({
  favorites = [],
  onRemoveFavorite,
  isLoading = false,
}) => {
  return (
    <DataTableWrapper
      title="Mes Favoris & Coups de Cœur"
      subtitle="Vos logements et véhicules sauvegardés pour vos prochains voyages"
      dataCount={favorites.length}
      isLoading={isLoading}
      emptyMessage="Aucun coup de cœur sauvegardé pour l'instant."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
        {favorites.map((fav) => (
          <div
            key={fav.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 flex flex-col justify-between hover:shadow-md transition-shadow"
          >
            <div>
              <img
                src={fav.image || 'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?w=400'}
                alt={fav.title}
                className="w-full h-36 object-cover rounded-lg mb-3"
              />
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                {fav.title || fav.name}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                📍 {fav.city || 'Maroc'} · {fav.price} MAD
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {fav.type || 'Hébergement'}
              </span>
              {onRemoveFavorite && (
                <button
                  onClick={() => onRemoveFavorite(fav.id, fav.type)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </DataTableWrapper>
  );
};

export default FavoritesTab;
