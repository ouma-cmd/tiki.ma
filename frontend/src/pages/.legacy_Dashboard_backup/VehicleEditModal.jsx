import React, { useState } from 'react';

/**
 * Modale d'édition complète de la Fiche Véhicule (Partagée entre Espace Auto & Immo)
 */
export const VehicleEditModal = ({ isOpen, car, onClose, onSave }) => {
  if (!isOpen || !car) return null;

  // État local du formulaire pré-rempli avec les données du véhicule
  const [formData, setFormData] = useState({
    id: car.id,
    brand: car.brand || '',
    model: car.model || '',
    category: car.category || car.categories?.[0] || 'Berline Prestige',
    status: car.status || (car.tag?.toLowerCase().includes('indispo') ? 'En révision' : 'Disponible'),
    statusTag: car.statusTag || 'g',
    pricePerDay: car.pricePerDay || 1800,
    plate: car.plate || (car.id === 1 ? '26-A-89420' : car.id === 2 ? '11-B-34201' : '33-D-51209'),
    transmission: car.transmission || 'Automatique 9G-TRONIC',
    fuel: car.fuel || 'Hybride Rechargeable',
    seats: car.seats || 5,
    luggage: car.luggage || '4 valises',
    driver: car.driver || 'Hamid B. (Casablanca)',
    photo: car.photo || car.photos?.[0]?.url || 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
  });

  // Mettre à jour un champ du formulaire
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Mettre à jour le statut et la couleur du badge associé
  const handleStatusChange = (val) => {
    let tag = 'g';
    if (val.includes('mission') || val.includes('Loué')) tag = 'a';
    else if (val.includes('révision') || val.includes('Maintenance')) tag = 'o';
    else tag = 'g';

    setFormData((prev) => ({
      ...prev,
      status: val,
      statusTag: tag,
    }));
  };

  // Enregistrer les modifications
  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...car,
      ...formData,
      pricePerDay: Number(formData.pricePerDay),
      seats: Number(formData.seats),
    });
  };

  return (
    <div className="dash-modal-overlay" onClick={onClose}>
      <div
        className="dash-modal"
        style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '20px' }}>Modifier la fiche véhicule</h3>
            <span style={{ fontSize: '13px', color: 'var(--m)' }}>
              {formData.brand} {formData.model} · ID #{formData.id}
            </span>
          </div>
          <button
            type="button"
            className="pill"
            onClick={onClose}
            style={{ fontSize: '16px', lineHeight: 1 }}
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          {/* 1. Marque et Modèle */}
          <div className="dash-modal-grid">
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Marque du véhicule
              </label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => handleChange('brand', e.target.value)}
                placeholder="Ex: Mercedes-Benz, Porsche, Toyota"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Modèle précis
              </label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => handleChange('model', e.target.value)}
                placeholder="Ex: Classe S W223, Land Cruiser 300"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                required
              />
            </div>
          </div>

          {/* 2. Catégorie et Statut */}
          <div className="dash-modal-grid">
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Catégorie
              </label>
              <select
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="Berline Prestige">Berline Prestige</option>
                <option value="SUV & 4x4">SUV & 4x4</option>
                <option value="Luxe & Premium">Luxe & Premium</option>
                <option value="Familial">Familial (7 places)</option>
                <option value="Économique">Économique</option>
                <option value="Électrique">Électrique</option>
                <option value="Sport">Sport</option>
                <option value="Avec chauffeur">Avec chauffeur VIP</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Statut du véhicule
              </label>
              <select
                value={formData.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="Disponible">Disponible / Actif</option>
                <option value="En mission">En mission / Loué</option>
                <option value="En révision">En révision / Maintenance</option>
              </select>
            </div>
          </div>

          {/* 3. Tarif journalier & Immatriculation */}
          <div className="dash-modal-grid">
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Tarif journalier (MAD / jour)
              </label>
              <input
                type="number"
                min="100"
                step="50"
                value={formData.pricePerDay}
                onChange={(e) => handleChange('pricePerDay', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Immatriculation
              </label>
              <input
                type="text"
                placeholder="Ex: 26-A-89420"
                value={formData.plate}
                onChange={(e) => handleChange('plate', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                required
              />
            </div>
          </div>

          {/* 4. Boîte de vitesse / Transmission & Motorisation / Carburant */}
          <div className="dash-modal-grid">
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Boîte de vitesse / Transmission
              </label>
              <select
                value={formData.transmission}
                onChange={(e) => handleChange('transmission', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="Automatique 9G-TRONIC">Automatique 9G-TRONIC</option>
                <option value="Automatique EDC">Automatique EDC</option>
                <option value="Automatique DSG7">Automatique DSG7</option>
                <option value="Automatique Dual Motor">Automatique Dual Motor</option>
                <option value="Tiptronic S 8 rapports">Tiptronic S 8 rapports</option>
                <option value="Automatique">Automatique standard</option>
                <option value="Manuelle 6 vitesses">Manuelle 6 vitesses</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Motorisation & Carburant
              </label>
              <select
                value={formData.fuel}
                onChange={(e) => handleChange('fuel', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="Hybride Rechargeable">Hybride Rechargeable</option>
                <option value="Diesel V6 Bi-Turbo">Diesel V6 Bi-Turbo</option>
                <option value="Diesel">Diesel</option>
                <option value="Essence V8 Biturbo">Essence V8 Biturbo</option>
                <option value="Essence TSI">Essence TSI</option>
                <option value="100% Électrique (533 km)">100% Électrique (533 km)</option>
              </select>
            </div>
          </div>

          {/* 5. Capacité (Places & Bagages) */}
          <div className="dash-modal-grid">
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Nombre de places
              </label>
              <select
                value={formData.seats}
                onChange={(e) => handleChange('seats', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="2">2 places</option>
                <option value="4">4 places</option>
                <option value="5">5 places</option>
                <option value="7">7 places</option>
                <option value="8">8 places</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Capacité bagages
              </label>
              <select
                value={formData.luggage}
                onChange={(e) => handleChange('luggage', e.target.value)}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              >
                <option value="2 valises">2 valises</option>
                <option value="3 valises">3 valises</option>
                <option value="4 valises">4 valises</option>
                <option value="5 valises">5 valises</option>
                <option value="6 valises">6 valises</option>
              </select>
            </div>
          </div>

          {/* 6. Chauffeur assigné */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
              Chauffeur assigné
            </label>
            <select
              value={formData.driver}
              onChange={(e) => handleChange('driver', e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            >
              <option value="Hamid B. (Casablanca)">Hamid B. (Chauffeur VIP Casablanca)</option>
              <option value="Rachid T. (Marrakech)">Rachid T. (Chauffeur VIP Marrakech)</option>
              <option value="Amine K. (Tanger)">Amine K. (Chauffeur VIP Tanger)</option>
              <option value="Youssef M. (Agadir)">Youssef M. (Chauffeur VIP Agadir)</option>
              <option value="Location sans chauffeur">Location sans chauffeur (Conduite autonome)</option>
            </select>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="bt o"
              onClick={onClose}
              style={{ flex: 1, minWidth: '120px' }}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="bt d"
              style={{ flex: 1.6, minWidth: '180px' }}
            >
              Enregistrer les modifications
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
