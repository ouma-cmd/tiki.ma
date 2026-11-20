import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { useBooking, useAuth, useFavorites } from './store/hooks';
import { favoritesApi } from './services/api';
import {
  Header,
  Footer,
  MobileNav,
  CookieBanner,
  InfoModal,
  LightboxModal,
  Toast,
  FloatingChatWidget,
  FloatingViewMode,
} from './components';
import { AppRoutes, ScrollToTop } from './router';

const AppContent = () => {
  const { selectPropertyForBooking } = useBooking();
  const { user, isAuthenticated } = useAuth();
  const { setAllFavorites } = useFavorites();
  const routerNavigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');

  // Synchronisation globale des Favoris MySQL pour l'utilisateur connecté (survie F5 & isolation stricte)
  useEffect(() => {
    let isMounted = true;
    if (isAuthenticated && user?.id) {
      favoritesApi.getFavorites()
        .then((res) => {
          if (!isMounted) return;
          if (Array.isArray(res?.favorite_ids)) {
            setAllFavorites(res.favorite_ids);
          } else if (Array.isArray(res?.favorites)) {
            const keys = [];
            (res.property_ids || []).forEach(pid => keys.push(Number(pid), String(pid), `prop-${pid}`, `property-${pid}`));
            (res.car_ids || []).forEach(cid => keys.push(`car-${cid}`, `vehicle-${cid}`));
            setAllFavorites(keys);
          }
        })
        .catch((err) => {
          console.warn('[App] Erreur chargement initial des favoris MySQL:', err);
        });
    } else if (!isAuthenticated) {
      setAllFavorites([]);
    }
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id]);

  // App-level state
  const [selectedCar, setSelectedCar] = useState(null);
  const [destinationQuery, setDestinationQuery] = useState('');
  const [searchGuests, setSearchGuests] = useState(0);
  const [infoModalKey, setInfoModalKey] = useState(null);

  // Global Image Lightbox Modal State
  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    photos: [],
    initialIndex: 0,
    title: '',
    subtitle: '',
  });

  const handleSelectProperty = (prop) => {
    selectPropertyForBooking(prop);
    routerNavigate(`/property/${prop.id}`);
  };

  const handleSelectCar = (car) => {
    setSelectedCar(car);
    routerNavigate(`/car/${car.id}`, { state: car });
  };

  const handleOpenLightbox = (item, initialIndex = 0) => {
    if (!item) return;
    const photos = item.photos || item.gallery || (item.image ? [item.image] : []);
    if (photos.length === 0) return;

    setLightboxState({
      isOpen: true,
      photos,
      initialIndex,
      title: item.name || `${item.brand} ${item.model}`,
      subtitle: item.city || item.specs || '',
    });
  };

  const handleCloseLightbox = () => {
    setLightboxState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSearchSubmit = () => {
    const q = destinationQuery ? `q=${encodeURIComponent(destinationQuery)}` : '';
    const g = searchGuests > 0 ? `guests=${searchGuests}` : '';
    const qs = [q, g].filter(Boolean).join('&');
    routerNavigate(qs ? `/search?${qs}` : '/search');
  };

  return (
    <>
      <ScrollToTop />

      <a className="skip" href="#main">
        Aller au contenu
      </a>

      {/* Global Header */}
      <Header
        onSearchSubmit={handleSearchSubmit}
        destinationQuery={destinationQuery}
        setDestinationQuery={setDestinationQuery}
        searchGuests={searchGuests}
        setSearchGuests={setSearchGuests}
      />

      {/* Route Views */}
      <main id="main" className={isDashboard ? 'main-fluid-dashboard' : ''}>
        <AppRoutes
          destinationQuery={destinationQuery}
          searchGuests={searchGuests}
          selectedCar={selectedCar}
          onSelectProperty={handleSelectProperty}
          onSelectCar={handleSelectCar}
          onOpenLightbox={handleOpenLightbox}
        />
      </main>

      {/* Global Footer */}
      <Footer onOpenInfoModal={(key) => setInfoModalKey(key)} />

      {/* Mobile Bottom Navigation Bar (visible <= 1000px) */}
      <MobileNav />

      {/* Global Modals & Notifications */}
      <CookieBanner />
      <InfoModal modalKey={infoModalKey} onClose={() => setInfoModalKey(null)} />
      <LightboxModal
        isOpen={lightboxState.isOpen}
        onClose={handleCloseLightbox}
        photos={lightboxState.photos}
        initialIndex={lightboxState.initialIndex}
        title={lightboxState.title}
        subtitle={lightboxState.subtitle}
      />

      {/* Bouton Flottant Mode Photos Réelles (Bas-Gauche) - Visible uniquement si connecté */}
      {isAuthenticated && <FloatingViewMode />}

      {/* Widget de Messagerie Flottant Style LinkedIn (Bas-Droite) - Visible uniquement si connecté */}
      {isAuthenticated && <FloatingChatWidget />}
    </>
  );
};

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
      <Toast />
    </Provider>
  );
}
