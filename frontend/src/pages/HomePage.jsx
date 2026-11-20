import React, { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { propertiesApi, carsApi, publicApi } from "../services";
import { PropertyCard } from "../components/PropertyCard";
import { PropertyCardSkeleton } from "../components/PropertyCardSkeleton";
import { CarCard } from "../components/CarCard";
import { Icon } from "../components/Icons";

// Composant réutilisable pour une rangée de logements avec défilement
const PropertyRow = ({ title, link, properties, onSelectProperty, onOpenLightbox, onNavigate, loading }) => {
  const rowRef = useRef(null);

  // Faire défiler vers la gauche (-1) ou la droite (+1)
  const scroll = (direction) => {
    if (rowRef.current) {
      rowRef.current.scrollBy({ left: direction * 560, behavior: "smooth" });
    }
  };

  return (
    <div className="sec">
      <div className="sh">
        <h2 className="h">{title}</h2>
        <div className="arr">
          <button className="all" onClick={() => onNavigate(link)}>
            Voir tout
          </button>
          {!loading && (
            <>
              <button aria-label="Précédent" onClick={() => scroll(-1)}>‹</button>
              <button aria-label="Suivant" onClick={() => scroll(1)}>›</button>
            </>
          )}
        </div>
      </div>
      <div className={loading ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" : "row"} ref={rowRef}>
        {loading
          ? Array.from({ length: 4 }).map((_, index) => <PropertyCardSkeleton key={index} />)
          : properties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onClick={() => onSelectProperty(property)}
                onOpenLightbox={onOpenLightbox}
              />
            ))}
      </div>
    </div>
  );
};

export const HomePage = ({
  navigate: propNavigate,
  onSelectProperty,
  onSelectCar,
  onOpenLightbox,
}) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const carsRef = useRef(null);

  // Données des logements et véhicules (depuis MySQL / Laravel API)
  const [properties, setProperties] = useState([]);
  const [cars, setCars] = useState(() => carsApi.getInitial?.() || []);
  const [loading, setLoading] = useState(true);

  // Statistiques réelles globales de la plateforme (100% dynamiques depuis MySQL tiki_ma)
  const [stats, setStats] = useState({ properties: 0, cars: 0, cities: 0, rating: '4,9' });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    publicApi
      .getPlatformStats()
      .then((res) => {
        if (!isMounted) return;
        const d = res?.data || res || {};
        setStats({
          properties: d.properties_count ?? d.properties ?? 0,
          cars: d.cars_count ?? d.cars ?? 0,
          cities: d.cities_count ?? d.cities ?? 0,
          rating: d.average_rating ?? d.rating ?? '4,9',
        });
      })
      .catch((err) => {
        console.warn('[HomePage] Erreur chargement statistiques plateforme:', err);
      })
      .finally(() => {
        if (isMounted) setStatsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Chargement des données au démarrage et écoute des mises à jour en direct
  useEffect(() => {
    let isMounted = true;

    const loadData = () => {
      setLoading(true);
      Promise.all([propertiesApi.getAll(), carsApi.getAll()])
        .then(([propsData, carsData]) => {
          if (isMounted) {
            if (Array.isArray(propsData)) setProperties(propsData);
            if (Array.isArray(carsData)) setCars(carsData);
          }
        })
        .catch((err) => console.error("[Axios HomePage error]", err))
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    };

    loadData();

    // Réactivité en direct : si un logement est ajouté, supprimé ou modifié
    const handlePropertiesUpdated = (event) => {
      if (!isMounted) return;
      if (event?.detail?.action === 'create' && event?.detail?.property) {
        setProperties((prev) => {
          const exists = prev.some((p) => String(p.id) === String(event.detail.property.id));
          return exists ? prev : [event.detail.property, ...prev];
        });
      }
      propertiesApi.getAll().then((updatedList) => {
        if (isMounted && Array.isArray(updatedList)) {
          setProperties(updatedList);
        }
      });
    };

    // Réactivité en direct : si un véhicule est supprimé, modifié ou ajouté
    const handleCarsUpdated = (event) => {
      if (!isMounted) return;
      if (event?.detail?.action === 'delete' && event?.detail?.id) {
        setCars((prev) => prev.filter((c) => String(c.id) !== String(event.detail.id)));
      }
      carsApi.getAll().then((updatedList) => {
        if (isMounted && Array.isArray(updatedList)) {
          setCars(updatedList);
        }
      });
    };

    window.addEventListener('tiki:properties-updated', handlePropertiesUpdated);
    window.addEventListener('tiki:cars-updated', handleCarsUpdated);
    window.addEventListener('storage', loadData);
    window.addEventListener('focus', loadData);

    return () => {
      isMounted = false;
      window.removeEventListener('tiki:properties-updated', handlePropertiesUpdated);
      window.removeEventListener('tiki:cars-updated', handleCarsUpdated);
      window.removeEventListener('storage', loadData);
      window.removeEventListener('focus', loadData);
    };
  }, []);

  // Faire défiler la rangée des véhicules
  const scrollCars = (direction) => {
    if (carsRef.current) {
      carsRef.current.scrollBy({ left: direction * 560, behavior: "smooth" });
    }
  };

  // Filtrage simple par catégorie
  const topRated = [...properties].sort((a, b) => b.rating - a.rating);
  const riads = properties.filter((p) => p.type === "Riad");
  const villas = properties.filter((p) => p.type === "Villa");
  const appartements = properties.filter(
    (p) => p.type === "Appartement" || p.city === "Casablanca"
  );

  // Liste des sections de logements à afficher
  const sections = [
    { title: "Coups de cœur Tiki", link: "/search", items: topRated },
    { title: "Riads · Médinas du Maroc", link: "/search?type=Riad", items: riads },
    { title: "Villas · Piscines et océan", link: "/search?type=Villa", items: villas },
    { title: "Appartements · Urbain", link: "/search?type=Appartement", items: appartements },
  ];

  return (
    <section className="pg on" id="p-home">
      {/* Rangées de logements — Immédiatement en haut sous la barre de recherche */}
      <div id="rows" style={{ marginTop: '12px' }}>
        {sections.map((section) => (
          <PropertyRow
            key={section.title}
            title={section.title}
            link={section.link}
            properties={section.items}
            loading={loading}
            onSelectProperty={onSelectProperty}
            onOpenLightbox={onOpenLightbox}
            onNavigate={navigate}
          />
        ))}

        {/* Rangée des véhicules */}
        <div className="sec">
          <div className="sh">
            <h2 className="h">Conciergerie auto · Exclusif Maroc</h2>
            <div className="arr">
              <button className="all" onClick={() => navigate("/cars")}>
                Voir tout
              </button>
              {!loading && (
                <>
                  <button aria-label="Précédent" onClick={() => scrollCars(-1)}>‹</button>
                  <button aria-label="Suivant" onClick={() => scrollCars(1)}>›</button>
                </>
              )}
            </div>
          </div>
          <div className={loading ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" : "row"} ref={carsRef}>
            {loading
              ? Array.from({ length: 4 }).map((_, index) => <PropertyCardSkeleton key={index} />)
              : cars.map((car) => (
                  <CarCard
                    key={`home-car-${car.id}`}
                    car={car}
                    showBookButton={false}
                    onClick={() => onSelectCar && onSelectCar(car)}
                    onOpenLightbox={onOpenLightbox}
                  />
                ))}
          </div>
        </div>
      </div>

      {/* Éléments de réassurance */}
      <div className="trust" style={{ marginTop: '36px' }}>
        <div>
          <i><Icon name="shield" /></i>
          <p>
            <b>Paiements sécurisés</b>
            <span>Chiffrement SSL 256-bit</span>
          </p>
        </div>
        <div>
          <i><Icon name="users" /></i>
          <p>
            <b>Voyageurs vérifiés</b>
            <span>Identité validée par Tiki</span>
          </p>
        </div>
        <div>
          <i><Icon name="car" /></i>
          <p>
            <b>Conciergerie automobile</b>
            <span>1ère plateforme au Maroc</span>
          </p>
        </div>
        <div>
          <i><Icon name="phone" /></i>
          <p>
            <b>Support 24h/7j</b>
            <span>Équipe basée au Maroc</span>
          </p>
        </div>
      </div>

      {/* Chiffres clés connectés dynamiquement à MySQL tiki_ma */}
      <div className="st" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginTop: "24px" }}>
        <div>
          {statsLoading ? (
            <div
              className="animate-pulse"
              style={{
                height: "28px",
                width: "80px",
                margin: "0 auto 6px",
                background: "#e2e8f0",
                borderRadius: "6px",
              }}
            />
          ) : (
            <b>{stats.properties > 0 ? `${stats.properties.toLocaleString('fr-FR')}+` : '0+'}</b>
          )}
          <span>Logements</span>
        </div>

        <div>
          {statsLoading ? (
            <div
              className="animate-pulse"
              style={{
                height: "28px",
                width: "80px",
                margin: "0 auto 6px",
                background: "#e2e8f0",
                borderRadius: "6px",
              }}
            />
          ) : (
            <b>{stats.cars > 0 ? `${stats.cars.toLocaleString('fr-FR')}+` : '0+'}</b>
          )}
          <span>Véhicules</span>
        </div>

        <div>
          {statsLoading ? (
            <div
              className="animate-pulse"
              style={{
                height: "28px",
                width: "60px",
                margin: "0 auto 6px",
                background: "#e2e8f0",
                borderRadius: "6px",
              }}
            />
          ) : (
            <b>{stats.cities}</b>
          )}
          <span>Villes</span>
        </div>

        <div>
          {statsLoading ? (
            <div
              className="animate-pulse"
              style={{
                height: "28px",
                width: "60px",
                margin: "0 auto 6px",
                background: "#e2e8f0",
                borderRadius: "6px",
              }}
            />
          ) : (
            <b>{stats.rating}</b>
          )}
          <span>Note moyenne</span>
        </div>
      </div>

      {/* Bloc Plateforme — Déplacé tout en bas de la page */}
      <div className="hero" style={{ marginTop: '40px', marginBottom: '32px' }}>
        <div>
          <h1>Auto, immobilier et services, partout au Maroc</h1>
          <p>
            Réservez un riad, louez une voiture ou organisez un transfert
            aéroport depuis une seule plateforme.
          </p>
          <div className="hb">
            <button className="bt" onClick={() => navigate("/search")}>
              Explorer les logements
            </button>
            <button className="bt o" onClick={() => navigate("/cars")}>
              Louer une voiture
            </button>
          </div>
        </div>

        {/* Liens rapides vers les rubriques */}
        <div className="pil">
          <button onClick={() => navigate("/search")}>
            <Icon name="home" />
            <span>
              <b>Immobilier</b>Riads, villas et appartements
            </span>
          </button>
          <button onClick={() => navigate("/cars")}>
            <Icon name="car" />
            <span>
              <b>Auto</b>Location, chauffeur, self-drive
            </span>
          </button>
          <button onClick={() => navigate("/services")}>
            <Icon name="bell" />
            <span>
              <b>Services</b>Transferts, circuits, événements
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};

export const Home = HomePage;
export { StatsBanner } from "../components/StatsBanner";
export default HomePage;
