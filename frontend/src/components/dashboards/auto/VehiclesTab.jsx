import React from 'react';
import DataTableWrapper from '../common/DataTableWrapper';
import { getCarMainImage, handleCarImageError } from '../../../utils/imageHelper';

export const VehiclesTab = ({
  vehicles = [],
  searchQuery = '',
  onSearchChange,
  onAddVehicle,
  onEditVehicle,
  onToggleStatus,
  onDeleteVehicle,
  isLoading = false,
}) => {
  const filteredVehicles = vehicles.filter((v) => {
    const q = searchQuery.toLowerCase();
    const name = `${v.brand || ''} ${v.model || ''} ${v.name || ''}`.toLowerCase();
    const plate = (v.plate || v.registration_plate || '').toLowerCase();
    return name.includes(q) || plate.includes(q);
  });

  return (
    <DataTableWrapper
      title="Flotte Automobile"
      subtitle="Gestion de votre parc de véhicules, statuts et tarifs"
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Rechercher par modèle, matricule..."
      dataCount={filteredVehicles.length}
      isLoading={isLoading}
      emptyMessage="Aucun véhicule trouvé."
      actions={
        onAddVehicle && (
          <button
            onClick={onAddVehicle}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
          >
            <span>+</span> Ajouter un véhicule
          </button>
        )
      }
    >
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
            <th className="py-3 px-4">Véhicule</th>
            <th className="py-3 px-4">Matricule</th>
            <th className="py-3 px-4">Catégorie</th>
            <th className="py-3 px-4">Prix / Jour</th>
            <th className="py-3 px-4">Caution CMI</th>
            <th className="py-3 px-4">Statut</th>
            <th className="py-3 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {filteredVehicles.map((car) => {
            const isAvail = car.status === 'Disponible' || car.status === 'disponible';
            return (
              <tr
                key={car.id}
                className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
              >
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={getCarMainImage(car)}
                      alt={car.name || `${car.brand} ${car.model}`}
                      className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                      onError={handleCarImageError}
                    />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {car.brand} {car.model}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {car.transmission || 'Automatique'} · {car.fuel || 'Diesel'}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono font-medium text-slate-700 dark:text-slate-300">
                  {car.plate || car.registration_plate || '—'}
                </td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium">
                    {Array.isArray(car.categories)
                      ? car.categories[0]
                      : car.category || 'SUV'}
                  </span>
                </td>
                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                  {car.pricePerDay || car.price_per_day || 0} MAD
                </td>
                <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-400">
                  {car.deposit || 5000} MAD
                </td>
                <td className="py-3 px-4">
                  <button
                    onClick={() => onToggleStatus && onToggleStatus(car.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                      isAvail
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isAvail ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {isAvail ? 'Disponible' : 'En location'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {onEditVehicle && (
                      <button
                        onClick={() => onEditVehicle(car)}
                        className="px-2.5 py-1 text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors font-medium"
                      >
                        Modifier
                      </button>
                    )}
                    {onDeleteVehicle && (
                      <button
                        onClick={() => onDeleteVehicle(car.id)}
                        className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors font-medium"
                      >
                        Supprimer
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

export default VehiclesTab;
