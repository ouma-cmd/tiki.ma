import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import { useBooking } from './store/hooks';
import {
  Header,
  Footer,
  MobileNav,
  CookieBanner,
  InfoModal,
  LightboxModal,
  Toast,
} from './components';
import { AppRoutes, ScrollToTop } from './router';

const AppContent = () => {
  const { selectPropertyForBooking } = useBooking();
  const routerNavigate = useNavigate();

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
    routerNavigate(`/car/${car.id}`);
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
      <main id="main">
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
