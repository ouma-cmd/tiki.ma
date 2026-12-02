// Export centralisé et propre de toutes les pages de l'application
export { HomePage, HomePage as default, HomePage as Home } from './HomePage';
export { SearchPage, SearchPage as Search } from './SearchPage';
export { PropertyDetailPage, PropertyDetailPage as PropertyDetail, PropertyDetailPage as PropertyDetails } from './PropertyDetailPage';
export { CarsPage, CarsPage as Cars } from './CarsPage';
export { CarDetailPage, CarDetailPage as CarDetail, CarDetailPage as CarDetails } from './CarDetailPage';
export { BookingPage, BookingPage as Booking } from './BookingPage';
export { BookingCheckout } from './BookingCheckout';
export { OwnerPage, OwnerPage as Owner } from './OwnerPage';
export { AuthPage, AuthPage as Auth } from './AuthPage';
export { Login, default as LoginPage } from './Login';
export { OAuthCallback } from './OAuthCallback';
export { ContactPage, ContactPage as Contact } from './ContactPage';
export { HostGatewayPage, HostGatewayPage as HostGateway } from './HostGatewayPage';
export { ConciergePage, ServicesPage, ServicesPage as Services } from './ConciergePage';

// Pages Légales et Assistance
export { HelpPage, HelpPage as Help } from './HelpPage';
export { AboutPage, AboutPage as About } from './AboutPage';
export { TermsPage, TermsPage as Terms } from './TermsPage';
export { PrivacyPage, PrivacyPage as Privacy } from './PrivacyPage';

// 5 Tableaux de bord principaux de l'application
export {
  ClientDashboard,
  ClientDashboard as TravelerDashboard,
  ClientDashboard as UserDashboard,
  HosterImmoDashboard,
  HosterImmoDashboard as ImmoDashboard,
  LoueurAutoDashboard,
  LoueurAutoDashboard as AutoDashboard,
  MixteDashboard,
  SuperAdminDashboard,
  SuperAdminDashboard as AdminDashboard,
} from './dashboards';
