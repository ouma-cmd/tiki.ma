import React, { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { propertiesApi, carsApi } from "../services";
import { PropertyCard } from "../components/PropertyCard";
import { CarCard } from "../components/CarCard";
import { Icon } from "../components/Icons";

// Composant réutilisable pour une rangée de logements avec défilement
const PropertyRow = ({ title, link, properties, onSelectProperty, onOpenLightbox, onNavigate }) => {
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
          <button aria-label="Précédent" onClick={() => scroll(-1)}>‹</button>
          <button aria-label="Suivant" onClick={() => scroll(1)}>›</button>
        </div>
      </div>
      <div className="row" ref={rowRef}>
        {properties.map((prop) => (
          <PropertyCard
            key={prop.id}
            property={prop}
            onClick={() => onSelectProperty(prop)}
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

  // Chargement des données au démarrage et écoute des mises à jour en direct
  useEffect(() => {
    let isMounted = true;

    const loadData = () => {
      Promise.all([propertiesApi.getAll(), carsApi.getAll()])
        .then(([propsData, carsData]) => {
          if (isMounted) {
            if (Array.isArray(propsData)) setProperties(propsData);
            if (Array.isArray(carsData)) setCars(carsData);
          }
        })
        .catch((err) => console.error("[Axios HomePage error]", err));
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
      {/* Bannière principale */}
      <div className="hero">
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

      {/* Rangées de logements */}
      <div id="rows">
        {sections.map((section) => (
          <PropertyRow
            key={section.title}
            title={section.title}
            link={section.link}
            properties={section.items}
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
              <button aria-label="Précédent" onClick={() => scrollCars(-1)}>‹</button>
              <button aria-label="Suivant" onClick={() => scrollCars(1)}>›</button>
            </div>
          </div>
          <div className="row" ref={carsRef}>
            {cars.map((car) => (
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
      <div className="trust">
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

      {/* Chiffres clés */}
      <div className="st" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginTop: "20px" }}>
        <div><b>4 200+</b><span>Logements</span></div>
        <div><b>350+</b><span>Véhicules</span></div>
        <div><b>12</b><span>Villes</span></div>
        <div><b>4,9</b><span>Note moyenne</span></div>
      </div>
    </section>
  );
};
