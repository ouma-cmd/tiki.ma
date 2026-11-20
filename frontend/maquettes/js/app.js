// ==========================================================================
// TIKI MAROC (tiki.ma) - LOGIQUE APPLICATIVE COMPLETE (7 VUES PIXEL-PERFECT)
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================================================
  // SYSTÈME DE DIALOGUE DESIGN TIKI MAROC (ALERTES, CONFIRMATIONS, PROMPTS, TOASTS)
  // ==========================================================================
  const TIKI_ICONS = {
    success: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
    info: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    warning: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
    danger: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>'
  };

  function closeTikiDialog() {
    const overlay = document.getElementById('tikiDialogOverlay');
    if (overlay) {
      overlay.classList.remove('active');
      setTimeout(() => {
        overlay.style.display = 'none';
      }, 200);
    }
  }

  function showTikiAlert(message, customTitle, customType) {
    const overlay = document.getElementById('tikiDialogOverlay');
    const iconWrap = document.getElementById('tikiDialogIconWrap');
    const titleEl = document.getElementById('tikiDialogTitle');
    const categoryEl = document.getElementById('tikiDialogCategory');
    const bodyEl = document.getElementById('tikiDialogBody');
    const inputWrap = document.getElementById('tikiDialogInputWrap');
    const btnCancel = document.getElementById('btnTikiDialogCancel');
    const btnConfirm = document.getElementById('btnTikiDialogConfirm');

    if (!overlay) return;

    // Détection automatique du type
    let type = customType;
    const lower = (message || '').toLowerCase();
    if (!type) {
      if (lower.includes('succès') || lower.includes('confirmé') || lower.includes('validé') || lower.includes('bienvenue') || lower.includes('enregistré')) {
        type = 'success';
      } else if (lower.includes('refus') || lower.includes('supprim') || lower.includes('annul') || lower.includes('rejet')) {
        type = 'warning';
      } else {
        type = 'info';
      }
    }

    // Détection titre et corps de texte
    let title = customTitle;
    let body = message;
    if (!title && message && message.includes('\n')) {
      const lines = message.split('\n');
      const firstLine = lines[0].trim();
      if (firstLine.length < 55 && (firstLine.endsWith('!') || firstLine.endsWith(':') || !firstLine.includes('.'))) {
        title = firstLine.replace(/[:!]$/, '');
        body = lines.slice(1).join('\n').trim();
      }
    }
    if (!title) {
      title = type === 'success' ? 'Opération validée' : (type === 'warning' ? 'Attention' : 'Notification Tiki Maroc');
    }

    iconWrap.className = 'tiki-dialog-icon-wrap ' + type;
    iconWrap.innerHTML = TIKI_ICONS[type] || TIKI_ICONS.info;
    titleEl.textContent = title;
    categoryEl.textContent = type === 'success' ? 'Confirmation' : (type === 'warning' ? 'Alerte' : 'Information');
    bodyEl.textContent = body;

    inputWrap.style.display = 'none';
    btnCancel.style.display = 'none';
    btnConfirm.textContent = "D'accord";
    btnConfirm.className = 'tiki-dialog-btn primary';

    btnConfirm.onclick = () => closeTikiDialog();

    overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      overlay.classList.add('active');
      btnConfirm.focus();
    });
  }

  function showTikiConfirm(message, onConfirm, onCancel, customTitle, customType) {
    const overlay = document.getElementById('tikiDialogOverlay');
    const iconWrap = document.getElementById('tikiDialogIconWrap');
    const titleEl = document.getElementById('tikiDialogTitle');
    const categoryEl = document.getElementById('tikiDialogCategory');
    const bodyEl = document.getElementById('tikiDialogBody');
    const inputWrap = document.getElementById('tikiDialogInputWrap');
    const btnCancel = document.getElementById('btnTikiDialogCancel');
    const btnConfirm = document.getElementById('btnTikiDialogConfirm');

    if (!overlay) return;

    let type = customType || (message.toLowerCase().includes('supprim') || message.toLowerCase().includes('annul') ? 'danger' : 'warning');
    let title = customTitle || (type === 'danger' ? 'Confirmation requise' : 'Veuillez confirmer');

    iconWrap.className = 'tiki-dialog-icon-wrap ' + type;
    iconWrap.innerHTML = TIKI_ICONS[type] || TIKI_ICONS.warning;
    titleEl.textContent = title;
    categoryEl.textContent = 'Confirmation';
    bodyEl.textContent = message;

    inputWrap.style.display = 'none';
    btnCancel.style.display = 'block';
    btnCancel.textContent = 'Annuler';
    btnConfirm.textContent = 'Confirmer';
    btnConfirm.className = 'tiki-dialog-btn ' + (type === 'danger' ? 'danger' : 'primary');

    btnConfirm.onclick = () => {
      closeTikiDialog();
      if (typeof onConfirm === 'function') onConfirm();
    };

    btnCancel.onclick = () => {
      closeTikiDialog();
      if (typeof onCancel === 'function') onCancel();
    };

    overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      overlay.classList.add('active');
      btnConfirm.focus();
    });
  }

  function showTikiPrompt(message, defaultValue, onConfirm, customTitle) {
    const overlay = document.getElementById('tikiDialogOverlay');
    const iconWrap = document.getElementById('tikiDialogIconWrap');
    const titleEl = document.getElementById('tikiDialogTitle');
    const categoryEl = document.getElementById('tikiDialogCategory');
    const bodyEl = document.getElementById('tikiDialogBody');
    const inputWrap = document.getElementById('tikiDialogInputWrap');
    const inputEl = document.getElementById('tikiDialogInput');
    const btnCancel = document.getElementById('btnTikiDialogCancel');
    const btnConfirm = document.getElementById('btnTikiDialogConfirm');

    if (!overlay) return;

    iconWrap.className = 'tiki-dialog-icon-wrap info';
    iconWrap.innerHTML = TIKI_ICONS.info;
    titleEl.textContent = customTitle || 'Saisie requise';
    categoryEl.textContent = 'Action requise';
    bodyEl.textContent = message;

    inputWrap.style.display = 'block';
    inputEl.value = defaultValue || '';
    btnCancel.style.display = 'block';
    btnCancel.textContent = 'Annuler';
    btnConfirm.textContent = 'Valider';
    btnConfirm.className = 'tiki-dialog-btn primary';

    btnConfirm.onclick = () => {
      const val = inputEl.value.trim();
      closeTikiDialog();
      if (typeof onConfirm === 'function') onConfirm(val);
    };

    btnCancel.onclick = () => {
      closeTikiDialog();
    };

    overlay.style.display = 'flex';
    requestAnimationFrame(() => {
      overlay.classList.add('active');
      inputEl.focus();
      inputEl.select();
    });
  }

  function showTikiToast(message, type = 'info') {
    const container = document.getElementById('tikiToastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'tiki-toast-item ' + type;
    toast.innerHTML = `
      <span style="display:flex; align-items:center;">${TIKI_ICONS[type] || TIKI_ICONS.info}</span>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('exit');
      setTimeout(() => toast.remove(), 250);
    }, 3500);
  }

  // Remplacement global de window.alert par le modal Tiki
  window.alert = function(msg) {
    showTikiAlert(msg);
  };

  // Fermetures du dialogue
  document.getElementById('btnTikiDialogClose')?.addEventListener('click', closeTikiDialog);
  document.getElementById('tikiDialogOverlay')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeTikiDialog();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTikiDialog();
  });

  const state = {
    lang: 'fr',
    isLoggedIn: false,
    currentUser: null,
    userRole: 'client', // 'client' | 'host' | 'admin'
    userInitials: 'ML',
    currentView: 'view-home',
    isRealPhotosMode: false,
    favorites: new Set(),
    selectedItem: null,
    durationDays: 5,
    activeRoleRegister: 'voyageur',
    activeFilterType: 'all',
    activeFilterRating: 'all',
    activeCarCategory: 'all',
    selectedCities: new Set(),
    selectedAmenities: new Set(),
    priceMin: 200,
    priceMax: 5000,
    sortOption: 'pertinence'
  };

  // SVGs des illustrations minimalistes (conformes aux captures d'écran)
  const icons = {
    riad: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 20L24 8l14 12v20H10V20z"></path>
      <path d="M19 40V26a5 5 0 0 1 10 0v14"></path>
    </svg>`,
    palm: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M24 42V20"></path>
      <path d="M24 20c-5-5-13-5-17-1 5-4 13-2 17 1z"></path>
      <path d="M24 20c5-5 13-5 17-1-5-4-13-2-17 1z"></path>
      <path d="M24 20c-3-7-10-10-15-8 4-3 12-1 15 8z"></path>
      <path d="M24 20c3-7 10-10 15-8-4-3-12-1-15 8z"></path>
      <path d="M24 20V9"></path>
    </svg>`,
    building: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="10" y="18" width="12" height="22" rx="1.5"></rect>
      <rect x="25" y="10" width="13" height="30" rx="1.5"></rect>
      <line x1="14" y1="24" x2="18" y2="24"></line>
      <line x1="14" y1="30" x2="18" y2="30"></line>
      <line x1="29" y1="16" x2="34" y2="16"></line>
      <line x1="29" y1="22" x2="34" y2="22"></line>
      <line x1="29" y1="28" x2="34" y2="28"></line>
      <line x1="29" y1="34" x2="34" y2="34"></line>
    </svg>`,
    car: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 24l3-8h18l3 8"></path>
      <rect x="8" y="24" width="32" height="12" rx="3"></rect>
      <circle cx="15" cy="36" r="3" fill="currentColor"></circle>
      <circle cx="33" cy="36" r="3" fill="currentColor"></circle>
      <line x1="14" y1="29" x2="19" y2="29"></line>
      <line x1="29" y1="29" x2="34" y2="29"></line>
    </svg>`,
    bolt: `<svg viewBox="0 0 48 48" fill="currentColor">
      <path d="M27 4L11 26h12l-2 18 18-24H27l2-16z"/>
    </svg>`,
    bed: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M6 34h36M6 26h36M12 26v8M36 26v8"></path>
      <rect x="8" y="16" width="32" height="10" rx="3"></rect>
    </svg>`
  };

  function formatMoney(amount) {
    return new Intl.NumberFormat(state.lang === 'ar' ? 'ar-MA' : 'fr-MA').format(amount);
  }

  // ==========================================================================
  // NAVIGATION DES VUES SPA
  // ==========================================================================
    function saveSessionState() {
    try {
      const sess = {
        isLoggedIn: state.isLoggedIn,
        currentUser: state.currentUser,
        userRole: state.userRole,
        userInitials: state.userInitials,
        currentView: state.currentView
      };
      localStorage.setItem('tiki_maroc_session', JSON.stringify(sess));
    } catch (e) {
      console.warn('Could not save session to localStorage:', e);
    }
  }

  function loadSessionState() {
    try {
      const raw = localStorage.getItem('tiki_maroc_session');
      if (raw) {
        const sess = JSON.parse(raw);
        if (sess && sess.isLoggedIn) {
          state.isLoggedIn = true;
          state.currentUser = sess.currentUser || null;
          state.userRole = sess.userRole || 'client';
          state.userInitials = sess.userInitials || 'ML';
          if (sess.currentView && document.getElementById(sess.currentView)) {
            state.currentView = sess.currentView;
          }
        }
      }
    } catch (e) {
      console.warn('Could not load session from localStorage:', e);
    }
  }

  function showView(viewId) {
    state.currentView = viewId;
    document.querySelectorAll('.page-view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    if (target) target.classList.add('active');

    // Mise à jour de l'onglet actif dans le header
    document.querySelectorAll('.nav-tab-btn').forEach(b => b.classList.remove('active'));
    if (viewId === 'view-home') {
      document.getElementById('navTabAll')?.classList.add('active');
    } else if (viewId === 'view-logements') {
      document.getElementById('navTabLodgings')?.classList.add('active');
    } else if (viewId === 'view-voitures') {
      document.getElementById('navTabCars')?.classList.add('active');
    } else if (viewId === 'view-services') {
      document.getElementById('navTabServices')?.classList.add('active');
    }

    if (viewId === 'view-devenir-hote') {
      updateHostEstimator();
    } else if (viewId === 'view-client-dashboard') {
      state.isLoggedIn = true;
      state.userRole = 'client';
      state.userInitials = 'ML';
      updateAuthUI();
      switchDashTab('pane-overview');
      renderDashFavorites();
      renderChatMessages();
      updateFavCounts();
    } else if (viewId === 'view-host-dashboard') {
      state.isLoggedIn = true;
      state.userRole = 'host';
      state.userInitials = 'KE';
      updateAuthUI();
      switchHostTab('host-pane-overview');
      if (typeof renderHostCalendarGrid === 'function') {
        renderHostCalendarGrid();
      }
      if (typeof initAllCustomSelects === 'function') {
        initAllCustomSelects();
      }
    } else if (viewId === 'view-admin-dashboard') {
      state.isLoggedIn = true;
      state.userRole = 'admin';
      state.userInitials = 'AD';
      updateAuthUI();
      switchAdminTab('admin-pane-overview');
      if (typeof initAllCustomSelects === 'function') {
        initAllCustomSelects();
      }
    } else if (viewId === 'view-car-dashboard') {
      state.isLoggedIn = true;
      state.userRole = 'car_host';
      state.userInitials = 'AR';
      updateAuthUI();
      switchCarTab('car-pane-overview');
      if (typeof renderCarCalendarGrid === 'function') {
        renderCarCalendarGrid();
      }
      if (typeof initAllCustomSelects === 'function') {
        initAllCustomSelects();
      }
    } else if (viewId === 'view-mixed-dashboard') {
      state.isLoggedIn = true;
      state.userRole = 'mixed';
      state.userInitials = 'KM';
      updateAuthUI();
      switchMixedTab('mixed-pane-overview');
      if (typeof renderMixedCalendarGrid === 'function') {
        renderMixedCalendarGrid();
      }
      if (typeof initAllCustomSelects === 'function') {
        initAllCustomSelects();
      }
    }

    closeUserDropdown();
    saveSessionState();
    if (window.location.hash !== '#' + viewId) {
      window.location.hash = '#' + viewId;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Clic Logo -> Retour Accueil
  document.getElementById('logoLink').addEventListener('click', () => showView('view-home'));
  document.getElementById('footerLogo').addEventListener('click', () => showView('view-home'));

  // Navigation par onglets Header
  document.getElementById('navTabAll').addEventListener('click', () => showView('view-home'));
  document.getElementById('navTabLodgings').addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('navTabCars').addEventListener('click', () => {
    showView('view-voitures');
    renderCatalogCars();
  });
  document.getElementById('navTabServices').addEventListener('click', () => {
    showView('view-services');
    renderServicesList();
  });

  // Liens Accueil vers autres vues
  document.getElementById('btnHeroLodgings').addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('btnHeroCars').addEventListener('click', () => {
    showView('view-voitures');
    renderCatalogCars();
  });
  document.getElementById('heroCardImmo').addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('heroCardAuto').addEventListener('click', () => {
    showView('view-voitures');
    renderCatalogCars();
  });
  document.getElementById('heroCardServices').addEventListener('click', () => {
    showView('view-services');
    renderServicesList();
  });

  document.getElementById('linkViewAllCoupsDeCoeur')?.addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('linkViewAllRiads')?.addEventListener('click', () => {
    showView('view-logements');
    setFilterType('riad');
  });
  document.getElementById('linkViewAllVillas')?.addEventListener('click', () => {
    showView('view-logements');
    setFilterType('villa');
  });
  document.getElementById('linkViewAllApparts')?.addEventListener('click', () => {
    showView('view-logements');
    setFilterType('appartement');
  });
  document.getElementById('linkViewAllVoitures')?.addEventListener('click', () => {
    showView('view-voitures');
    renderCatalogCars();
  });

  // Footer Navigation
  document.getElementById('footerLinkLodgings').addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkCars').addEventListener('click', () => {
    showView('view-voitures');
    renderCatalogCars();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkServices').addEventListener('click', () => {
    showView('view-services');
    renderServicesList();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkRent')?.addEventListener('click', () => {
    showView('view-devenir-hote');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkDash').addEventListener('click', () => {
    showView('view-client-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkAdmin')?.addEventListener('click', () => {
    showView('view-admin-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkCreate').addEventListener('click', () => {
    showView('view-register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkContact')?.addEventListener('click', () => {
    showView('view-contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkHelp')?.addEventListener('click', () => {
    showView('view-contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerLinkAbout').addEventListener('click', () => {
    alert("Tiki.ma — Première plateforme marocaine tout-en-un alliant hébergement de charme et mobilité premium.");
  });
  document.getElementById('footerBannerExploreBtn')?.addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('footerBannerRentBtn')?.addEventListener('click', () => {
    showView('view-devenir-hote');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.querySelectorAll('.footer-city-chip[data-footer-city]').forEach(btn => {
    btn.addEventListener('click', () => {
      const city = btn.getAttribute('data-footer-city');
      state.selectedCities.clear();
      if (city) state.selectedCities.add(city);
      document.querySelectorAll('.city-check').forEach(chk => {
        chk.checked = (chk.value === city);
      });
      showView('view-logements');
      renderCatalogLodgings();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // ==========================================================================
  // USER DROPDOWN MENU
  // ==========================================================================
  const userMenuBtn = document.getElementById('btnUserMenu');
  const userDropdown = document.getElementById('userDropdownMenu');

  function toggleUserDropdown() {
    userDropdown.classList.toggle('active');
  }

  function closeUserDropdown() {
    userDropdown.classList.remove('active');
  }

  userMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleUserDropdown();
  });

  document.addEventListener('click', (e) => {
    if (!userDropdown.contains(e.target) && e.target !== userMenuBtn) {
      closeUserDropdown();
    }
  });

  // ==========================================================================
  // GESTION DU STATUT AUTH & DES DEUX MENUS (SANS CONNECTER vs CONNECTÉ)
  // ==========================================================================
  function updateAuthUI() {
    const loggedOutMenu = document.getElementById('dropdownMenuLoggedOut');
    const loggedInMenu = document.getElementById('dropdownMenuLoggedIn');
    const avatarCircle = document.getElementById('headerUserAvatar');
    const guestIcon = document.getElementById('headerGuestIcon');

    if (state.isLoggedIn) {
      if (loggedOutMenu) loggedOutMenu.style.display = 'none';
      if (loggedInMenu) loggedInMenu.style.display = 'block';
      if (avatarCircle) {
        avatarCircle.style.display = 'flex';
        avatarCircle.textContent = state.userInitials || 'ML';
      }
      if (guestIcon) guestIcon.style.display = 'none';
    } else {
      if (loggedOutMenu) loggedOutMenu.style.display = 'block';
      if (loggedInMenu) loggedInMenu.style.display = 'none';
      if (avatarCircle) avatarCircle.style.display = 'none';
      if (guestIcon) guestIcon.style.display = 'flex';
    }

    const liAvatar = document.getElementById('liMsgMyAvatar');
    if (liAvatar) {
      liAvatar.textContent = state.isLoggedIn ? (state.userInitials || 'ML') : 'TK';
    }
  }

  function handleLogout() {
    state.isLoggedIn = false;
    state.currentUser = null;
    state.userRole = 'client';
    state.userInitials = 'ML';
    try {
      localStorage.removeItem('tiki_maroc_session');
    } catch (e) {}
    window.location.hash = '';
    updateAuthUI();
    closeUserDropdown();
    alert("Déconnexion réussie. À très bientôt sur Tiki Maroc !");
    showView('view-home');
  }

  // --- MENU 1 : SANS CONNECTER (Image 1) ---
  document.getElementById('menuItemLogin')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-login');
  });
  document.getElementById('menuItemRegister')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-register');
  });
  document.getElementById('menuItemAuto')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-voitures');
    renderCatalogCars();
  });
  document.getElementById('menuItemHost')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-devenir-hote');
  });
  document.getElementById('menuItemHostDashboardLoggedOut')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-host-dashboard');
  });
  document.getElementById('menuItemAdminLoggedOut')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-admin-dashboard');
  });
  document.getElementById('menuItemContact')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // --- MENU 2 : CONNECTÉ (Image 2) ---
  document.getElementById('menuItemMySpace')?.addEventListener('click', () => {
    closeUserDropdown();
    if (state.userRole === 'host') {
      showView('view-host-dashboard');
    } else if (state.userRole === 'admin') {
      showView('view-admin-dashboard');
    } else {
      showView('view-client-dashboard');
    }
  });
  document.getElementById('menuItemHostDashboard')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-host-dashboard');
  });
  document.getElementById('menuItemAdminDashboard')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-admin-dashboard');
  });
  document.getElementById('footerLinkHostDash')?.addEventListener('click', () => {
    showView('view-host-dashboard');
  });
  document.getElementById('menuItemSearchLodging')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('menuItemRentCar')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-voitures');
    renderCatalogCars();
  });
  document.getElementById('menuItemContactAuth')?.addEventListener('click', () => {
    closeUserDropdown();
    showView('view-contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.getElementById('menuItemLogout')?.addEventListener('click', handleLogout);

  document.getElementById('linkGoToRegister').addEventListener('click', () => showView('view-register'));
  document.getElementById('linkGoToLogin').addEventListener('click', () => showView('view-login'));
  document.getElementById('btnBecomeHost')?.addEventListener('click', () => {
    showView('view-devenir-hote');
  });

  // ==========================================================================
  // AUTHENTIFICATION ACTIONS
  // ==========================================================================
  document.querySelectorAll('.demo-acc').forEach(link => {
    link.addEventListener('click', () => {
      const email = link.dataset.email;
      document.getElementById('loginEmail').value = email;
      document.getElementById('loginPassword').value = "tiki12345";
    });
  });

  document.getElementById('formLogin').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value || 'user@tiki.ma';
    state.isLoggedIn = true;

    if (email.includes('admin')) {
      state.currentUser = 'Super-Admin';
      state.userRole = 'admin';
      state.userInitials = 'AD';
      updateAuthUI();
      alert(`Authentification Super-Admin réussie (Double facteur MFA validé) !\nAccès accordé à la Console d'Administration Tiki Maroc.`);
      showView('view-admin-dashboard');
    } else if (email.includes('immo')) {
      state.currentUser = 'Karim El Mansouri';
      state.userRole = 'host';
      state.userInitials = 'KE';
      updateAuthUI();
      alert(`Bienvenue Karim El Mansouri !\nConnexion réussie avec ${email}.\nAccès accordé à votre Conciergerie Immobilière Tiki Maroc.`);
      showView('view-host-dashboard');
    } else {
      state.currentUser = 'Marie Laurent';
      state.userRole = 'client';
      state.userInitials = 'ML';
      updateAuthUI();
      alert(`Bienvenue sur Tiki Maroc !\nConnexion réussie avec ${email}.\nRedirection vers votre espace client.`);
      showView('view-client-dashboard');
    }
  });

  function setRegisterRole(role) {
    state.activeRoleRegister = role;
    document.querySelectorAll('.auth-role-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.role === role);
    });
  }

  document.querySelectorAll('.auth-role-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      setRegisterRole(tab.dataset.role);
    });
  });

  document.getElementById('formRegister').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const roleNames = { voyageur: "Voyageur", immo: "Concierge Immobilier", auto: "Concierge Auto" };
    alert(`Compte Tiki Maroc créé avec succès pour ${name} (${roleNames[state.activeRoleRegister]}) !\nUn email de confirmation a été envoyé à ${email}.`);
    showView('view-home');
  });

  // ==========================================================================
  // RENDU DES CARTES ACCUEIL & CATALOGUE
  // ==========================================================================
  function createCardElement(item, isHousingCatalog = false) {
    const isAr = state.lang === 'ar';
    const type = isAr ? item.type_ar : item.type_fr;
    const title = isAr ? item.title_ar : item.title_fr;
    const unit = isAr ? item.unit_ar : item.unit_fr;
    const isFav = state.favorites.has(item.id);

    let iconSvg = icons.riad;
    if (item.iconType === 'palm') iconSvg = icons.palm;
    else if (item.iconType === 'building') iconSvg = icons.building;
    else if (item.iconType === 'car') iconSvg = icons.car;
    else if (item.iconType === 'bolt') iconSvg = icons.bolt;

    const card = document.createElement('div');
    card.className = 'item-card';
    card.dataset.id = item.id;

    card.innerHTML = `
      <div class="card-visual ${item.theme}">
        <span class="card-white-pill"></span>
        <button class="card-btn-favorite ${isFav ? 'active' : ''}" aria-label="Favoris">
          <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
        </button>
        <div class="card-visual-icon">${iconSvg}</div>
        <img class="card-visual-image" src="${item.image}" alt="${title}" loading="lazy">
      </div>

      <div class="card-details">
        <h3 class="card-type">${type}</h3>
        <p class="card-title">${title}</p>
        <div class="card-price-rating">
          <span class="card-price">${formatMoney(item.price)} ${unit}</span>
          ${item.rating ? `
            <span class="card-rating">
              <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              ${item.rating}
            </span>
          ` : ''}
        </div>
      </div>
    `;

    // Cœur favori
    const favBtn = card.querySelector('.card-btn-favorite');
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.favorites.has(item.id)) {
        state.favorites.delete(item.id);
        favBtn.classList.remove('active');
      } else {
        state.favorites.add(item.id);
        favBtn.classList.add('active');
      }
      updateFavCounts();
      if (state.currentView === 'view-client-dashboard') {
        renderDashFavorites();
      }
    });

    // Clic -> Logement va vers la fiche détail (Image 4), Voiture va vers Devis Modal
    card.addEventListener('click', () => {
      if (item.theme && item.theme.includes('car')) {
        openModal(item);
      } else {
        showDetailView(item);
      }
    });

    return card;
  }

  function renderAllCarousels() {
    renderCarousel('carouselCoupsDeCoeur', tikiData.coupsDeCoeur);
    renderCarousel('carouselRiads', tikiData.riads);
    renderCarousel('carouselVillas', tikiData.villas);
    renderCarousel('carouselAppartements', tikiData.appartements);
    renderCarousel('carouselVoitures', tikiData.voitures);
  }

  function renderCarousel(id, items) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = '';
    items.forEach(it => el.appendChild(createCardElement(it)));
  }

  // Slider Arrows
  document.querySelectorAll('.btn-slider-arrow[data-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      const carousel = document.getElementById(btn.dataset.target);
      if (!carousel) return;
      const scrollAmt = carousel.offsetWidth * 0.75;
      const sign = btn.dataset.dir === 'next' ? 1 : -1;
      const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
      carousel.scrollBy({ left: scrollAmt * (isRtl ? -sign : sign), behavior: 'smooth' });
    });
  });

  // ==========================================================================
  // PAGE 2 : LOGEMENTS CATALOGUE & FILTRES (IMAGE 1)
  // ==========================================================================
  function setFilterType(type) {
    state.activeFilterType = type;
    document.querySelectorAll('[data-filter-type]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filterType === type);
    });
    renderCatalogLodgings();
  }

  document.querySelectorAll('[data-filter-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      setFilterType(btn.dataset.filterType);
    });
  });

  document.querySelectorAll('[data-filter-rating]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeFilterRating = btn.dataset.filterRating;
      document.querySelectorAll('[data-filter-rating]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderCatalogLodgings();
    });
  });

  const priceMinInput = document.getElementById('filterPriceMin');
  const priceMaxInput = document.getElementById('filterPriceMax');
  if (priceMinInput && priceMaxInput) {
    priceMinInput.addEventListener('input', () => {
      state.priceMin = Number(priceMinInput.value) || 0;
      renderCatalogLodgings();
    });
    priceMaxInput.addEventListener('input', () => {
      state.priceMax = Number(priceMaxInput.value) || 99999;
      renderCatalogLodgings();
    });
  }

  document.querySelectorAll('.city-check').forEach(chk => {
    chk.addEventListener('change', () => {
      if (chk.checked) state.selectedCities.add(chk.value);
      else state.selectedCities.delete(chk.value);
      renderCatalogLodgings();
    });
  });

  document.querySelectorAll('.amenity-check').forEach(chk => {
    chk.addEventListener('change', () => {
      if (chk.checked) state.selectedAmenities.add(chk.value);
      else state.selectedAmenities.delete(chk.value);
      renderCatalogLodgings();
    });
  });

  document.getElementById('sortSelect')?.addEventListener('change', (e) => {
    state.sortOption = e.target.value;
    renderCatalogLodgings();
  });

  document.getElementById('btnResetFilters')?.addEventListener('click', () => {
    state.activeFilterType = 'all';
    state.activeFilterRating = 'all';
    state.selectedCities.clear();
    state.selectedAmenities.clear();
    state.priceMin = 200;
    state.priceMax = 5000;
    state.sortOption = 'pertinence';

    document.querySelectorAll('[data-filter-type]').forEach(b => b.classList.toggle('active', b.dataset.filterType === 'all'));
    document.querySelectorAll('[data-filter-rating]').forEach(b => b.classList.toggle('active', b.dataset.filterRating === 'all'));
    document.querySelectorAll('.city-check').forEach(c => c.checked = false);
    document.querySelectorAll('.amenity-check').forEach(c => c.checked = false);
    if (priceMinInput) priceMinInput.value = 200;
    if (priceMaxInput) priceMaxInput.value = 5000;
    if (document.getElementById('sortSelect')) document.getElementById('sortSelect').value = 'pertinence';

    renderCatalogLodgings();
  });

  document.getElementById('btnCarteToggle')?.addEventListener('click', () => {
    alert("Vue Carte interactive : Les 10 logements Tiki Maroc sont géolocalisés à Marrakech, Agadir, Casablanca, Fès, Tanger, Essaouira et Chefchaouen.");
  });

  function renderCatalogLodgings() {
    const grid = document.getElementById('catalogLodgingsGrid');
    if (!grid) return;

    let items = tikiData.catalogLodgings.filter(item => {
      // Type de bien
      if (state.activeFilterType !== 'all' && item.propertyType !== state.activeFilterType) return false;
      // Prix
      if (item.price < state.priceMin || item.price > state.priceMax) return false;
      // Ville
      if (state.selectedCities.size > 0 && !state.selectedCities.has(item.city)) return false;
      // Équipements
      if (state.selectedAmenities.size > 0) {
        for (const am of state.selectedAmenities) {
          if (!item.amenities || !item.amenities.includes(am)) return false;
        }
      }
      // Note
      if (state.activeFilterRating !== 'all') {
        const minRate = parseFloat(state.activeFilterRating);
        if ((item.ratingVal || 0) < minRate) return false;
      }
      return true;
    });

    // Tri
    if (state.sortOption === 'price-asc') {
      items.sort((a, b) => a.price - b.price);
    } else if (state.sortOption === 'price-desc') {
      items.sort((a, b) => b.price - a.price);
    } else if (state.sortOption === 'rating') {
      items.sort((a, b) => (b.ratingVal || 0) - (a.ratingVal || 0));
    }

    grid.innerHTML = '';
    items.forEach(it => grid.appendChild(createCardElement(it, true)));

    const countText = document.getElementById('catalogResultsCount');
    if (countText) {
      countText.innerHTML = `<strong>${items.length} logement${items.length > 1 ? 's' : ''}</strong> correspondent`;
    }
  }

  // ==========================================================================
  // PAGE 3 : VOITURES CATALOGUE & CATÉGORIES (IMAGE 2)
  // ==========================================================================
  document.querySelectorAll('.car-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeCarCategory = btn.dataset.carCat;
      document.querySelectorAll('.car-pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderCatalogCars();
    });
  });

  document.getElementById('btnCarsToServices')?.addEventListener('click', () => {
    showView('view-services');
    renderServicesList();
  });

  document.getElementById('btnCarsEstimate')?.addEventListener('click', () => {
    document.getElementById('carsCatalogGrid')?.scrollIntoView({ behavior: 'smooth' });
  });

  function renderCatalogCars() {
    const grid = document.getElementById('carsCatalogGrid');
    if (!grid) return;

    let items = tikiData.catalogCars.filter(car => {
      if (state.activeCarCategory === 'all') return true;
      return car.categories && car.categories.includes(state.activeCarCategory);
    });

    grid.innerHTML = '';
    items.forEach(car => {
      let iconSvg = icons.car;
      if (car.iconType === 'bolt') iconSvg = icons.bolt;

      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div class="card-visual ${car.theme}">
          <span class="card-white-pill"></span>
          <div class="card-visual-icon">${iconSvg}</div>
          <img class="card-visual-image" src="${car.image}" alt="${car.title_fr}" loading="lazy">
        </div>

        <div class="card-details">
          <h3 class="card-type">${car.title_fr}</h3>
          <p class="card-title">${car.specs_fr}</p>
          <div class="card-price-rating" style="margin-bottom:10px;">
            <span class="card-price">${formatMoney(car.price)} ${car.unit_fr}</span>
          </div>
          <button class="btn-hero-blue btn-reserve-car" style="width:100%; border-radius:var(--radius-pill); padding:8px 0; font-size:0.86rem; font-weight:700;">
            Réserver
          </button>
        </div>
      `;

      card.querySelector('.btn-reserve-car').addEventListener('click', (e) => {
        e.stopPropagation();
        openModal(car);
      });

      card.addEventListener('click', () => {
        openModal(car);
      });

      grid.appendChild(card);
    });
  }

  // ==========================================================================
  // PAGE 4 : SERVICES CONCIERGERIE & TRANSFERT AÉROPORT (IMAGE 3)
  // ==========================================================================
  document.getElementById('btnScrollToTransfer')?.addEventListener('click', () => {
    document.getElementById('airportTransferSection')?.scrollIntoView({ behavior: 'smooth' });
  });

  function renderServicesList() {
    const grid = document.getElementById('servicesCardsGrid');
    if (!grid) return;
    grid.innerHTML = '';

    tikiData.servicesList.forEach(srv => {
      const card = document.createElement('div');
      card.className = 'service-item-card';
      card.innerHTML = `
        <div>
          <div class="service-icon-bubble">
            ${srv.iconSvg}
          </div>
          <h4>${srv.title}</h4>
          <p>${srv.desc}</p>
        </div>
        <div>
          <div class="service-price-tag">${srv.price}</div>
          <button class="btn-service-action" style="width:100%;">${srv.actionText}</button>
        </div>
      `;

      card.querySelector('.btn-service-action').addEventListener('click', () => {
        if (srv.actionType === 'transfer') {
          document.getElementById('airportTransferSection')?.scrollIntoView({ behavior: 'smooth' });
        } else if (srv.actionType === 'contact') {
          alert(`Service "${srv.title}" :\nVotre demande d'organisation d'événement ou cortège VIP a bien été prise en compte. Un conseiller dédié Tiki vous contactera sous 2h.`);
        } else {
          openModal({
            id: srv.id,
            theme: 'terracotta',
            type_fr: 'Service Conciergerie Tiki',
            title_fr: srv.title,
            price: parseInt(srv.price.replace(/\D/g, '')) || 800,
            unit_fr: 'MAD',
            cleaningFee: 0,
            serviceFee: 50
          });
        }
      });

      grid.appendChild(card);
    });
  }

  document.getElementById('formAirportTransfer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const airport = document.getElementById('tfAirport').value;
    const flight = document.getElementById('tfFlight').value;
    const vehicle = document.getElementById('tfVehicle').value;
    alert(`Réservation confirmée !\nTransfert aéroport réservé avec succès à ${airport} (Vol ${flight}).\nVéhicule : ${vehicle}.\nVotre chauffeur privé vous attendra avec un panneau nominatif et le suivi de vol en temps réel.`);
  });

  // ==========================================================================
  // PAGE 5 : FICHE DÉTAIL LOGEMENT (IMAGE 4)
  // ==========================================================================
  function showDetailView(item) {
    state.selectedItem = item;
    showView('view-detail');

    // Breadcrumb
    const breadCity = document.getElementById('detailBreadCity');
    const breadTitle = document.getElementById('detailBreadTitle');
    if (breadCity) breadCity.textContent = item.cityName || 'Marrakech';
    if (breadTitle) breadTitle.textContent = item.title_fr;

    // Header info
    document.getElementById('detailTagType').textContent = item.propertyType ? (item.propertyType.charAt(0).toUpperCase() + item.propertyType.slice(1)) : 'Riad';
    document.getElementById('detailTitle').textContent = item.title_fr;
    document.getElementById('detailRatingLine').textContent = `★ ${item.rating || '4,97'} · ${item.reviewsCount || 184} avis · ${item.cityName || 'Marrakech'}`;

    // Specs
    document.getElementById('detailSpecsChambres').textContent = item.chambres || 4;
    document.getElementById('detailSpecsVoyageurs').textContent = item.voyageurs || 8;
    document.getElementById('detailSpecsSdb').textContent = item.sdb || 3;
    document.getElementById('detailSpecsSurface').textContent = item.surface || 320;
    document.getElementById('detailDesc').textContent = item.description || "Niché au cœur de Marrakech, ce bien a été restauré dans le respect des traditions marocaines. Patio, zellige et sérénité absolue à deux pas des souks.";

    // Mosaïque visuelle
    const mosaicLarge = document.getElementById('mosaicLarge');
    if (mosaicLarge) {
      mosaicLarge.className = `mosaic-left-large ${item.theme || 'terracotta'}`;
    }

    // Host
    const host = item.host || { name: "Karim El Mansouri", initials: "KM", badge: "Superhôte · Depuis 2020" };
    document.getElementById('hostAvatarInitials').textContent = host.initials;
    document.getElementById('hostName').textContent = host.name;
    document.getElementById('hostBadge').textContent = host.badge;

    // Sticky Booking Widget Math
    const nights = 5;
    const base = item.price * nights;
    const service = Math.round(base * 0.1);
    const tva = Math.round((base + service) * 0.1);
    const total = base + service + tva;

    document.getElementById('widgetPrice').textContent = `${formatMoney(item.price)} MAD`;
    document.getElementById('widgetRating').textContent = `★ ${item.rating || '4,97'} · ${item.reviewsCount || 184} avis`;
    document.getElementById('widgetCalcBaseLabel').textContent = `${formatMoney(item.price)} × ${nights} nuits`;
    document.getElementById('widgetCalcBaseVal').textContent = `${formatMoney(base)} MAD`;
    document.getElementById('widgetCalcServiceVal').textContent = `${formatMoney(service)} MAD`;
    document.getElementById('widgetCalcTvaVal').textContent = `${formatMoney(tva)} MAD`;
    document.getElementById('widgetCalcTotalVal').textContent = `${formatMoney(total)} MAD`;
  }

  document.getElementById('detailBreadHome')?.addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });
  document.getElementById('detailBreadCity')?.addEventListener('click', () => {
    showView('view-logements');
    renderCatalogLodgings();
  });

  document.getElementById('btnWidgetReserve')?.addEventListener('click', () => {
    if (state.selectedItem) {
      openModal(state.selectedItem);
    } else {
      alert("Demande de réservation envoyée avec succès à l'hôte !");
    }
  });

  document.getElementById('btnWidgetSave')?.addEventListener('click', () => {
    const id = state.selectedItem ? state.selectedItem.id : 'default';
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      document.getElementById('btnWidgetSave').textContent = "Sauvegarder";
    } else {
      state.favorites.add(id);
      document.getElementById('btnWidgetSave').textContent = "Sauvegardé";
    }
    updateFavCounts();
    if (state.currentView === 'view-client-dashboard') {
      renderDashFavorites();
    }
  });

  document.getElementById('btnContactHost')?.addEventListener('click', () => {
    const name = state.selectedItem?.host?.name || "Karim El Mansouri";
    showTikiPrompt(
      `Envoyez un message direct à ${name} (Superhôte Tiki Maroc) :`,
      "Bonjour, votre riad est-il disponible pour un départ tardif ?",
      (msg) => {
        if (msg) {
          showTikiAlert("Message transmis directement à l'hôte ! Réponse moyenne sous 15 minutes.", "Message envoyé", "success");
        }
      },
      `Contacter ${name}`
    );
  });

  // ==========================================================================
  // MODAL DEVIS & RÉSERVATION (CAHIER DES CHARGES)
  // ==========================================================================
  const modal = document.getElementById('modalBooking');
  const modalHeroBg = document.getElementById('modalHeroBg');
  const modalHeroImg = document.getElementById('modalHeroImg');
  const modalHeroIcon = document.getElementById('modalHeroIcon');
  const modalTitle = document.getElementById('modalTitle');
  const modalSubtitle = document.getElementById('modalSubtitle');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  function openModal(item) {
    state.selectedItem = item;
    const isAr = state.lang === 'ar';

    modalTitle.textContent = isAr ? (item.type_ar || item.type_fr) : item.type_fr;
    modalSubtitle.textContent = isAr ? (item.title_ar || item.title_fr) : item.title_fr;

    modalHeroBg.className = `modal-header-hero ${item.theme || 'terracotta'}`;
    if (state.isRealPhotosMode && item.image) {
      modalHeroImg.src = item.image;
      modalHeroImg.style.display = 'block';
      modalHeroIcon.style.display = 'none';
    } else {
      modalHeroImg.style.display = 'none';
      modalHeroIcon.style.display = 'flex';
      let iconSvg = icons.riad;
      if (item.iconType === 'palm') iconSvg = icons.palm;
      else if (item.iconType === 'building') iconSvg = icons.building;
      else if (item.iconType === 'car') iconSvg = icons.car;
      else if (item.iconType === 'bolt') iconSvg = icons.bolt;
      modalHeroIcon.innerHTML = iconSvg;
    }

    const days = state.durationDays;
    const base = item.price * days;
    const cleaning = item.cleaningFee || 0;
    const service = item.serviceFee || Math.round(base * 0.05);
    const total = base + cleaning + service;
    const deposit = Math.round(total * 0.3);
    const balance = total - deposit;

    const rateLabel = isAr 
      ? `السعر الأساسي (${days} ${item.theme && item.theme.includes('car') ? 'أيام' : 'ليالي'})`
      : `Prix de base (${days} ${item.theme && item.theme.includes('car') ? 'jours' : 'nuits'})`;
    document.getElementById('modalQuoteRateLabel').textContent = rateLabel;
    document.getElementById('modalQuoteBasePrice').textContent = `${formatMoney(base)} MAD`;

    const rowCleaning = document.getElementById('rowCleaningFee');
    if (cleaning === 0) {
      rowCleaning.style.display = 'none';
    } else {
      rowCleaning.style.display = 'flex';
      document.getElementById('modalQuoteCleaning').textContent = `${formatMoney(cleaning)} MAD`;
    }

    document.getElementById('modalQuoteService').textContent = `${formatMoney(service)} MAD`;
    document.getElementById('modalQuoteTotal').textContent = `${formatMoney(total)} MAD`;

    const depositText = isAr
      ? `${formatMoney(deposit)} درهم تؤدى بعد موافقة المضيف. الباقي ${formatMoney(balance)} درهم قبل الاستلام.`
      : `${formatMoney(deposit)} MAD à régler après acceptation de l'hôte. Solde de ${formatMoney(balance)} MAD avant la remise des clés.`;
    document.getElementById('modalDepositCalcText').textContent = depositText;

    modal.classList.add('active');
  }

  modalCloseBtn.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });

  document.getElementById('btnSubmitBooking').addEventListener('click', () => {
    const isAr = state.lang === 'ar';
    alert(isAr
      ? "تم إرسال طلب الحجز بنجاح إلى المضيف! سيتوصل بالطلب للموافقة عليه قبل أي أداء مالي وفقاً لقواعد تيكي المغرب."
      : "Demande transmise avec succès à l'hôte ! Conformément aux règles Tiki Maroc, l'hôte doit accepter avant tout débit bancaire.");
    modal.classList.remove('active');
  });

  // Switcher Mode Maquette vs Photos Réelles
  const btnTogglePhoto = document.getElementById('btnTogglePhotoDesign');
  const viewModeIcon = document.getElementById('viewModeIcon');
  const viewModeText = document.getElementById('viewModeText');

  btnTogglePhoto.addEventListener('click', () => {
    state.isRealPhotosMode = !state.isRealPhotosMode;
    document.body.classList.toggle('show-real-photos', state.isRealPhotosMode);

    if (state.isRealPhotosMode) {
      viewModeIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';
      viewModeText.textContent = state.lang === 'ar' ? 'وضع الصور الحقيقية' : 'Photos Réelles';
    } else {
      viewModeIcon.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>';
      viewModeText.textContent = state.lang === 'ar' ? 'وضع التصميم المعماري' : 'Mode Maquette';
    }
  });

  // Sélecteur de langue (FR / AR RTL)
  const btnLangToggle = document.getElementById('btnLangToggle');
  const langCurrentLabel = document.getElementById('langCurrentLabel');

  btnLangToggle.addEventListener('click', () => {
    state.lang = state.lang === 'fr' ? 'ar' : 'fr';
    const isAr = state.lang === 'ar';
    document.documentElement.setAttribute('lang', state.lang);
    document.documentElement.setAttribute('dir', isAr ? 'rtl' : 'ltr');
    langCurrentLabel.textContent = isAr ? 'AR' : 'FR';

    const t = tikiData.translations[state.lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      if (t[k]) el.textContent = t[k];
    });

    const destInput = document.getElementById('inputDest');
    if (destInput) destInput.placeholder = t.destinationPlaceholder;
    const datesInput = document.getElementById('inputDates');
    if (datesInput) datesInput.placeholder = t.datesPlaceholder;
    const guestsInput = document.getElementById('inputGuests');
    if (guestsInput) guestsInput.placeholder = t.guestsPlaceholder;

    renderAllCarousels();
    if (state.currentView === 'view-logements') renderCatalogLodgings();
    if (state.currentView === 'view-voitures') renderCatalogCars();
  });

  // Popover Destination
  const popoverDest = document.getElementById('popoverDest');
  document.getElementById('fieldDestination')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers();
    popoverDest?.classList.toggle('active');
  });

  document.querySelectorAll('#popoverDest .city-option').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      document.getElementById('inputDest').value = opt.textContent.trim();
      popoverDest?.classList.remove('active');
    });
  });

  // Popover Dates
  const popoverDates = document.getElementById('popoverDates');
  document.getElementById('fieldDates')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers();
    popoverDates?.classList.toggle('active');
  });

  document.querySelectorAll('.date-option').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      const text = opt.dataset.dateText;
      const inputDates = document.getElementById('inputDates');
      if (inputDates) inputDates.value = text;
      popoverDates?.classList.remove('active');
    });
  });

  // Popover Voyageurs (Accueil)
  const popoverGuests = document.getElementById('popoverGuests');
  const fieldGuests = document.getElementById('fieldGuests');
  const inputGuests = document.getElementById('inputGuests');

  fieldGuests?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers();
    popoverGuests?.classList.toggle('active');
  });

  document.querySelectorAll('#popoverGuests .guest-option-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('#popoverGuests .guest-option-item').forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      const text = item.dataset.guestsText;
      if (inputGuests) inputGuests.value = text;
      popoverGuests?.classList.remove('active');
    });
  });

  // Stepper Compteur Adultes / Enfants
  let countAdults = 2;
  let countChildren = 0;
  const countAdultsEl = document.getElementById('countAdults');
  const countChildrenEl = document.getElementById('countChildren');

  document.getElementById('btnAdultPlus')?.addEventListener('click', (e) => {
    e.stopPropagation();
    countAdults++;
    if (countAdultsEl) countAdultsEl.textContent = countAdults;
  });
  document.getElementById('btnAdultMinus')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (countAdults > 1) {
      countAdults--;
      if (countAdultsEl) countAdultsEl.textContent = countAdults;
    }
  });

  document.getElementById('btnChildPlus')?.addEventListener('click', (e) => {
    e.stopPropagation();
    countChildren++;
    if (countChildrenEl) countChildrenEl.textContent = countChildren;
  });
  document.getElementById('btnChildMinus')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (countChildren > 0) {
      countChildren--;
      if (countChildrenEl) countChildrenEl.textContent = countChildren;
    }
  });

  document.getElementById('btnApplyGuests')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const total = countAdults + countChildren;
    if (inputGuests) {
      inputGuests.value = `${total} voyageur${total > 1 ? 's' : ''}`;
    }
    popoverGuests?.classList.remove('active');
  });

  // Popover Voyageurs (Logements)
  const popoverGuestsLogements = document.getElementById('popoverGuestsLogements');
  const fieldGuestsLogements = document.getElementById('fieldGuestsLogements');
  const inputGuestsLogements = document.getElementById('inputGuestsLogements');

  fieldGuestsLogements?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllPopovers();
    popoverGuestsLogements?.classList.toggle('active');
  });

  document.querySelectorAll('#popoverGuestsLogements .guest-option-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('#popoverGuestsLogements .guest-option-item').forEach(i => i.classList.remove('selected'));
      item.classList.add('selected');
      const text = item.dataset.guestsText;
      if (inputGuestsLogements) inputGuestsLogements.value = text;
      popoverGuestsLogements?.classList.remove('active');
    });
  });

  function closeAllPopovers() {
    popoverDest?.classList.remove('active');
    popoverDates?.classList.remove('active');
    popoverGuests?.classList.remove('active');
    popoverGuestsLogements?.classList.remove('active');
  }

  document.addEventListener('click', () => {
    closeAllPopovers();
  });

  // ==========================================================================
  // TABLEAU DE BORD CLIENT (ESPACE VOYAGEUR - SECTION 6 DU CAHIER DES CHARGES)
  // ==========================================================================

  function updateFavCounts() {
    const count = state.favorites.size;
    const kpiEl = document.getElementById('kpiFavCount');
    const badgeEl = document.getElementById('badgeFavCount');
    const kpiOverviewEl = document.getElementById('kpiOverviewFavCount');
    if (kpiEl) kpiEl.textContent = count;
    if (badgeEl) badgeEl.textContent = count;
    if (kpiOverviewEl) kpiOverviewEl.textContent = count;
  }

  // Sous-onglets du Dashboard (Sidebar)
  const dashTabTitles = {
    'pane-overview': 'Bonjour, Marie',
    'pane-stays': 'Mes séjours',
    'pane-cars': 'Mes locations auto',
    'pane-favorites': 'Favoris',
    'pane-messages': 'Messages',
    'pane-payments': 'Paiements',
    'pane-settings': 'Paramètres'
  };

  function switchDashTab(tabId) {
    document.querySelectorAll('.dash-side-link[data-dash-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dashTab === tabId);
    });
    document.querySelectorAll('#view-client-dashboard .dash-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });
    
    // Titre dynamique d'en-tête (Exactement comme dans les maquettes)
    const titleEl = document.getElementById('dashGreetingTitle');
    if (titleEl && dashTabTitles[tabId]) {
      titleEl.textContent = dashTabTitles[tabId];
    }

    if (tabId === 'pane-favorites') {
      renderDashFavorites();
    }
    if (tabId === 'pane-messages') {
      renderChatMessages();
    }
  }

  document.querySelectorAll('.dash-side-link[data-dash-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchDashTab(btn.dataset.dashTab);
    });
  });

  // Voir tout depuis la vue d'ensemble -> bascule vers Mes séjours
  document.getElementById('btnOverviewSeeAll')?.addEventListener('click', () => {
    switchDashTab('pane-stays');
  });

  // Bouton Déconnexion dans l'en-tête du Dashboard
  document.getElementById('btnDashLogout')?.addEventListener('click', handleLogout);

  // Filtres des réservations (Toutes / Confirmées / En attente / Passées)
  document.querySelectorAll('.dash-chip-btn[data-booking-filter]').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.dash-chip-btn').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const filter = chip.dataset.bookingFilter;
      document.querySelectorAll('.booking-dossier-card').forEach(card => {
        if (filter === 'all' || card.dataset.status === filter) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });

  // Modal 1 : Bon de réservation & Reçu (Voucher PDF)
  const modalVoucher = document.getElementById('modalVoucher');
  function openVoucherModal() {
    modalVoucher?.classList.add('active');
  }
  function closeVoucherModal() {
    modalVoucher?.classList.remove('active');
  }
  document.getElementById('btnOpenVoucherRiad')?.addEventListener('click', openVoucherModal);
  document.getElementById('btnReceiptAcompte')?.addEventListener('click', openVoucherModal);
  document.getElementById('btnOpenInvoicePenthouse')?.addEventListener('click', openVoucherModal);
  document.getElementById('btnInvoicePenthouseTable')?.addEventListener('click', openVoucherModal);
  document.getElementById('modalCloseVoucher')?.addEventListener('click', closeVoucherModal);
  modalVoucher?.addEventListener('click', (e) => {
    if (e.target === modalVoucher) closeVoucherModal();
  });

  // Modal 2 : Laisser un avis voyageur
  const modalReview = document.getElementById('modalReview');
  function openReviewModal() {
    modalReview?.classList.add('active');
  }
  function closeReviewModal() {
    modalReview?.classList.remove('active');
  }
  document.getElementById('btnLeaveReviewPenthouse')?.addEventListener('click', openReviewModal);
  document.getElementById('modalCloseReview')?.addEventListener('click', closeReviewModal);
  modalReview?.addEventListener('click', (e) => {
    if (e.target === modalReview) closeReviewModal();
  });

  let currentReviewRating = 5;
  document.querySelectorAll('#starRatingRow .star').forEach(star => {
    star.addEventListener('click', () => {
      currentReviewRating = parseInt(star.dataset.star, 10);
      document.querySelectorAll('#starRatingRow .star').forEach(s => {
        const val = parseInt(s.dataset.star, 10);
        s.style.color = val <= currentReviewRating ? '#f59e0b' : '#cbd5e1';
      });
    });
  });

  document.getElementById('formSubmitReview')?.addEventListener('submit', (e) => {
    e.preventDefault();
    alert(`Choukran Amine !\nVotre avis vérifié (${currentReviewRating} étoiles) a été publié pour le Penthouse Lusail.`);
    closeReviewModal();
    const btn = document.getElementById('btnLeaveReviewPenthouse');
    if (btn) {
      btn.textContent = "✓ Avis vérifié publié (5★)";
      btn.style.background = "#059669";
      btn.style.borderColor = "#059669";
      btn.disabled = true;
    }
  });

  // Modal 3 : Régler le solde 70%
  const modalPayBalance = document.getElementById('modalPayBalance');
  function openPayBalanceModal() {
    modalPayBalance?.classList.add('active');
  }
  function closePayBalanceModal() {
    modalPayBalance?.classList.remove('active');
  }
  document.getElementById('btnPayBalanceRiad')?.addEventListener('click', openPayBalanceModal);
  document.getElementById('btnPayBalanceTable')?.addEventListener('click', openPayBalanceModal);
  document.getElementById('modalClosePayBalance')?.addEventListener('click', closePayBalanceModal);
  modalPayBalance?.addEventListener('click', (e) => {
    if (e.target === modalPayBalance) closePayBalanceModal();
  });

  document.getElementById('formProcessBalance')?.addEventListener('submit', (e) => {
    e.preventDefault();
    alert("Paiement de 5 082 MAD validé avec succès par CMI / 3D-Secure !\nLe Dossier #TK-7821 (Riad Anour) est désormais soldé à 100%.");
    closePayBalanceModal();

    // Mettre à jour l'affichage dans le Dossier 1
    const totalRow = document.querySelector('.booking-dossier-card[data-status="confirmed"] .total-row');
    if (totalRow) {
      totalRow.innerHTML = `<span>Solde restant (70%)</span><strong style="color:#059669; font-size:1.05rem;">0 MAD (Soldé à 100% ✓)</strong>`;
    }
    const payBtn = document.getElementById('btnPayBalanceRiad');
    if (payBtn) {
      payBtn.textContent = "✓ Solde réglé (7 260 MAD)";
      payBtn.style.background = "#059669";
      payBtn.style.borderColor = "#059669";
      payBtn.disabled = true;
    }
    const payBtnTable = document.getElementById('btnPayBalanceTable');
    if (payBtnTable) {
      payBtnTable.textContent = "Réglé ✓";
      payBtnTable.style.background = "#059669";
      payBtnTable.disabled = true;
    }
    const tableStatusPill = document.querySelector('#pane-payments tbody tr:nth-child(2) td:nth-child(6)');
    if (tableStatusPill) {
      tableStatusPill.innerHTML = '<span class="status-pill confirmed">Soldé ✓</span>';
    }
    // Mettre à jour KPI Solde à régler
    const kpiSolde = document.querySelectorAll('.dash-kpi-card')[1]?.querySelector('.dash-kpi-num');
    if (kpiSolde) {
      kpiSolde.innerHTML = '0 <small style="font-size:0.8rem;">MAD</small>';
      kpiSolde.style.color = '#059669';
    }
  });

  // Actions Dossier 1 & 2
  document.getElementById('btnContactHostRiad')?.addEventListener('click', () => {
    switchDashTab('pane-messages');
    selectConversation('karim');
    const input = document.getElementById('inputChatMessage');
    if (input) {
      input.focus();
      input.placeholder = "Écrivez à Karim El Mansouri (Riad Anour)...";
    }
  });

  document.getElementById('btnModifyRiad')?.addEventListener('click', () => {
    showTikiPrompt(
      "Modifier les dates du séjour au Riad Anour (#TK-7821) :\nDates actuelles : 15 Nov - 20 Nov 2026\n\nEntrez vos nouvelles dates souhaitées :",
      "20 Nov - 25 Nov 2026",
      (dates) => {
        if (dates) {
          showTikiAlert(`Demande de modification transmise à Karim El Mansouri pour : "${dates}".\nVous recevrez une notification par SMS et email dès confirmation.`, "Dates modifiées", "success");
        }
      },
      "Modifier les dates"
    );
  });

  document.getElementById('btnCancelRiad')?.addEventListener('click', () => {
    showTikiConfirm(
      "Annulation du séjour au Riad Anour (#TK-7821) :\n\n• Annulation sans frais jusqu'à 5 jours avant l'arrivée (10 Nov 2026).\n• Votre acompte de 2 178 MAD sera intégralement recrédité sur votre carte CMI.\n\nConfirmer l'annulation ?",
      () => {
        const card = document.querySelector('.booking-dossier-card[data-status="confirmed"]');
        if (card) {
          card.dataset.status = 'cancelled';
          const pill = card.querySelector('.status-pill.confirmed');
          if (pill) {
            pill.className = 'status-pill cancelled';
            pill.textContent = 'Annulée';
          }
          const actionsRow = card.querySelector('.booking-actions-row');
          if (actionsRow) {
            actionsRow.innerHTML = '<span style="color:#ef4444; font-weight:700; font-size:0.9rem;">Dossier annulé · Remboursement de 2 178 MAD sous 48h.</span>';
          }
        }
        showTikiAlert("Votre réservation au Riad Anour a été annulée.\nLe remboursement de 2 178 MAD a été initié.", "Réservation annulée", "warning");
      },
      null,
      "Annulation de séjour",
      "danger"
    );
  });

  document.getElementById('btnViewQuoteCar')?.addEventListener('click', () => {
    alert("Devis Précontractuel Tiki Maroc — #TK-8402\n\n• Véhicule : Porsche Cayenne GTS Coupé\n• Durée : 3 jours (22 - 25 Nov 2026)\n• Prise en charge : Aéroport Agadir Al Massira (AGA)\n• Tarif base : 3 × 3 200 = 9 600 MAD\n• Assurance tous risques Tiki Guard : Incluse\n• Livraison aéroport : Incluse\n• Acompte exigible après acceptation du loueur : 2 880 MAD (30%)\n• Solde à régler à la prise en main : 6 720 MAD");
  });

  document.getElementById('btnWithdrawCar')?.addEventListener('click', () => {
    showTikiConfirm(
      "Retirer la demande de location pour la Porsche Cayenne GTS ?\nAucun débit n'a été effectué sur votre compte.",
      () => {
        const card = document.querySelector('.booking-dossier-card[data-status="pending"]');
        if (card) {
          card.style.opacity = '0.5';
          const actionsRow = card.querySelector('.booking-actions-row');
          if (actionsRow) {
            actionsRow.innerHTML = '<span style="color:#b45309; font-weight:700;">Demande retirée par le voyageur.</span>';
          }
        }
        showTikiAlert("La demande de location a été retirée avec succès.", "Demande retirée", "info");
      },
      null,
      "Retirer la demande",
      "warning"
    );
  });

  document.getElementById('btnRebookPenthouse')?.addEventListener('click', () => {
    const item = tikiData.appartements.find(a => a.id === 'appart-1') || tikiData.appartements[0];
    openModal(item);
  });

  // Messagerie intégrée
  const conversationsData = {
    karim: {
      avatar: 'KM',
      name: 'Karim El Mansouri',
      prop: 'Riad Anour — Superhôte · En ligne',
      messages: [
        { text: "Marhaban Amine ! Ravi d'accueillir votre séjour au Riad Anour le 15 Novembre. À quelle heure prévoyez-vous votre arrivée ?", sent: false },
        { text: "Bonjour Karim, notre vol atterrit à Marrakech Menara vers 14h30. Nous serons au Riad vers 15h30.", sent: true },
        { text: "Parfait ! Le thé à la menthe et les cornes de gazelle vous attendront dans le patio. Bonne préparation !", sent: false }
      ],
      autoReply: "Marhaban Amine ! Bien reçu votre message. Je serai là pour vous accueillir en personne. À très bientôt !"
    },
    agadir: {
      avatar: 'AGA',
      name: 'Agadir Prestige Cars',
      prop: 'Porsche Cayenne GTS Coupé · Loueur vérifié',
      messages: [
        { text: "Salam Amine, nous avons bien reçu votre demande de réservation pour la Porsche Cayenne GTS Coupé du 22 au 25 Novembre à l'aéroport d'Agadir.", sent: false },
        { text: "Votre permis B et votre CIN ont été validés avec succès par nos services. Nous finalisons votre dossier !", sent: false }
      ],
      autoReply: "Salam M. Yacoubi ! Notre agent assurera la remise des clés directement devant le Terminal Arrivées AGA avec le contrat pré-rempli."
    },
    support: {
      avatar: 'TK',
      name: 'Support Tiki Maroc 24/7',
      prop: 'Assistance client & Séquestre Tiki Guard',
      messages: [
        { text: "Bienvenue sur Tiki Maroc ! Notre équipe conciergerie et support est disponible 24h/24 et 7j/7 pour vous accompagner lors de vos séjours et locations.", sent: false },
        { text: "Vos réservations bénéficient toutes de la garantie Tiki Guard.", sent: false }
      ],
      autoReply: "Merci d'avoir contacté le support Tiki Maroc. Un conseiller dédié traite votre demande dans les plus brefs délais."
    }
  };

  let activeConvoKey = 'karim';

  function selectConversation(key) {
    activeConvoKey = key;
    const convo = conversationsData[key];
    if (!convo) return;

    document.querySelectorAll('.convo-item').forEach(item => {
      item.classList.toggle('active', item.dataset.convo === key);
    });

    const avatarEl = document.getElementById('chatActiveAvatar');
    const nameEl = document.getElementById('chatActiveName');
    const propEl = document.getElementById('chatActiveProp');
    if (avatarEl) avatarEl.textContent = convo.avatar;
    if (nameEl) nameEl.textContent = convo.name;
    if (propEl) propEl.textContent = convo.prop;

    renderChatMessages();
  }

  function renderChatMessages() {
    const container = document.getElementById('chatMessagesArea');
    if (!container) return;
    const convo = conversationsData[activeConvoKey];
    if (!convo) return;

    container.innerHTML = '';
    convo.messages.forEach(m => {
      const bubble = document.createElement('div');
      bubble.className = `chat-bubble ${m.sent ? 'sent' : 'received'}`;
      bubble.textContent = m.text;
      container.appendChild(bubble);
    });
    container.scrollTop = container.scrollHeight;
  }

  document.querySelectorAll('.convo-item[data-convo]').forEach(item => {
    item.addEventListener('click', () => {
      selectConversation(item.dataset.convo);
    });
  });

  document.getElementById('formSendChat')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('inputChatMessage');
    const text = input.value.trim();
    if (!text) return;

    const convo = conversationsData[activeConvoKey];
    convo.messages.push({ text, sent: true });
    input.value = '';
    renderChatMessages();

    setTimeout(() => {
      convo.messages.push({ text: convo.autoReply, sent: false });
      renderChatMessages();
    }, 850);
  });

  // Favoris dans le Dashboard
  function renderDashFavorites() {
    const emptyBox = document.getElementById('favEmptyStateBox');
    const grid = document.getElementById('dashFavGrid');

    const allItems = [
      ...tikiData.coupsDeCoeur,
      ...tikiData.riads,
      ...tikiData.villas,
      ...tikiData.appartements,
      ...tikiData.voitures
    ];

    const uniqueMap = new Map();
    allItems.forEach(item => {
      if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, item);
    });

    const favList = [];
    state.favorites.forEach(id => {
      if (uniqueMap.has(id)) favList.push(uniqueMap.get(id));
    });

    updateFavCounts();

    if (!grid) return;

    if (favList.length === 0) {
      if (emptyBox) emptyBox.style.display = 'block';
      grid.style.display = 'none';
      grid.innerHTML = '';
      return;
    }

    if (emptyBox) emptyBox.style.display = 'none';
    grid.style.display = 'grid';
    grid.innerHTML = '';

    favList.forEach(item => {
      const card = document.createElement('div');
      card.className = 'catalog-card-item';
      card.style.position = 'relative';
      const isCar = !!item.pricePerDay;
      const priceText = isCar ? `${item.pricePerDay} MAD / jour` : `${item.pricePerNight} MAD / nuit`;
      card.innerHTML = `
        <div class="card-thumb-canvas" style="background:${item.gradient || 'linear-gradient(135deg, #1451f1, #3b82f6)'};">
          <div class="card-thumb-badge">${item.city || 'Maroc'}</div>
        </div>
        <div class="card-meta-box">
          <strong class="card-meta-title">${item.title}</strong>
          <span class="card-meta-sub">${item.subtitle || ''}</span>
          <div class="card-meta-bottom" style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
            <span class="card-price-strong">${priceText}</span>
            <button class="btn-table-cancel" onclick="state.favorites.delete('${item.id}'); renderDashFavorites();">Retirer</button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  function renderChatMessages() {
    const container = document.getElementById('chatMessagesArea');
    if (!container) return;
    const convo = conversationsData[activeConvoKey];
    if (!convo) return;

    container.innerHTML = '';
    convo.messages.forEach(m => {
      const bubble = document.createElement('div');
      bubble.className = `chat-bubble ${m.sent ? 'sent' : 'received'}`;
      bubble.textContent = m.text;
      container.appendChild(bubble);
    });
    container.scrollTop = container.scrollHeight;
  }

  document.querySelectorAll('.convo-item[data-convo]').forEach(item => {
    item.addEventListener('click', () => {
      selectConversation(item.dataset.convo);
    });
  });

  document.getElementById('formSendChat')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('inputChatMessage');
    const text = input.value.trim();
    if (!text) return;

    const convo = conversationsData[activeConvoKey];
    convo.messages.push({ text, sent: true });
    input.value = '';
    renderChatMessages();

    setTimeout(() => {
      convo.messages.push({ text: convo.autoReply, sent: false });
      renderChatMessages();
    }, 850);
  });

  // Favoris dans le Dashboard
  function renderDashFavorites() {
    const grid = document.getElementById('dashFavoritesGrid');
    if (!grid) return;
    grid.innerHTML = '';

    const allItems = [
      ...tikiData.coupsDeCoeur,
      ...tikiData.riads,
      ...tikiData.villas,
      ...tikiData.appartements,
      ...tikiData.voitures
    ];

    const uniqueMap = new Map();
    allItems.forEach(item => {
      if (!uniqueMap.has(item.id)) uniqueMap.set(item.id, item);
    });

    const favList = [];
    state.favorites.forEach(id => {
      if (uniqueMap.has(id)) favList.push(uniqueMap.get(id));
    });

    updateFavCounts();

    if (favList.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1/-1; text-align:center; padding:40px 20px; background:var(--gray-50); border:1px dashed var(--gray-200); border-radius:18px;">
          <div style="display:flex; justify-content:center; margin-bottom:12px;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--gray-400);"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg></div>
          <h4 style="font-weight:800; color:#0f172a;">Aucun favori pour le moment</h4>
          <p style="font-size:0.85rem; color:var(--gray-500); max-width:400px; margin:6px auto 16px;">
            Cliquez sur l'icône de sauvegarde d'un riad, d'une villa ou d'une voiture pour le retrouver dans votre tableau de bord.
          </p>
          <button class="btn-confirm-booking" style="width:auto; padding:8px 20px;" onclick="document.getElementById('navTabLodgings').click();">
            Explorer les hébergements
          </button>
        </div>
      `;
      return;
    }

    favList.forEach(item => {
      grid.appendChild(createCardElement(item));
    });
  }

  // Documents KYC & Permis
  document.getElementById('dropzoneDoc')?.addEventListener('click', () => {
    showTikiPrompt(
      "Ajout de justificatif d'identité :\n1: Passeport biométrique\n2: Permis de conduire international\n3: Justificatif de domicile\n\nEntrez le nom du document :",
      "Passeport biométrique",
      (docName) => {
        if (!docName) return;
        const grid = document.querySelector('.dash-docs-grid');
        if (grid) {
          const docCard = document.createElement('div');
          docCard.className = 'doc-kyc-card';
          docCard.innerHTML = `
            <div style="display:flex; align-items:center; gap:14px;">
              <div class="doc-icon-box"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg></div>
              <div>
                <strong style="font-size:0.95rem; display:block;">${docName}</strong>
                <span style="font-size:0.78rem; color:var(--gray-500);">Téléversé aujourd'hui · En cours de validation</span>
              </div>
            </div>
            <span class="status-pill pending-host" style="font-size:0.75rem;">En révision</span>
          `;
          grid.appendChild(docCard);
          showTikiAlert(`Document "${docName}" téléversé avec succès.\nValidation par nos équipes sous 2h.`, "Document téléversé", "success");
        }
      },
      "Ajouter un document"
    );
  });

  // ==========================================================================
  // PARAMÈTRES UTILISATEUR (EXACTEMENT LA MAQUETTE FOURNIE)
  // ==========================================================================
  document.getElementById('formUserSettings')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('settingsName').value;
    state.currentUser = name;
    const headerAvatar = document.getElementById('headerUserAvatar');
    if (headerAvatar) {
      const initials = name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
      headerAvatar.textContent = initials || 'ML';
      state.userInitials = headerAvatar.textContent;
    }
    alert("Vos informations de profil ont été enregistrées avec succès !");
  });

  document.getElementById('formUserPassword')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const curr = document.getElementById('currentPassword').value;
    const next = document.getElementById('newPassword').value;
    if (next.length < 8) {
      alert("Le nouveau mot de passe doit comporter au moins 8 caractères.");
      return;
    }
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    alert("Votre mot de passe a été modifié avec succès.");
  });

  document.getElementById('btnSettingsLogout')?.addEventListener('click', handleLogout);

  document.getElementById('btnDeleteAccount')?.addEventListener('click', () => {
    showTikiConfirm(
      "Êtes-vous sûr de vouloir supprimer définitivement votre compte Tiki Maroc ?\nCette action est irréversible et supprimera toutes vos réservations.",
      () => {
        showTikiAlert("Votre compte Tiki Maroc a été supprimé. Nous espérons vous revoir bientôt !", "Compte supprimé", "info");
        handleLogout();
      },
      null,
      "Suppression du compte",
      "danger"
    );
  });

  document.getElementById('btnLogoutAllSessions')?.addEventListener('click', () => {
    showTikiConfirm(
      "Voulez-vous déconnecter toutes les autres sessions actives (mobiles et tablettes) ?",
      () => {
        showTikiAlert("Toutes les sessions secondaires ont été révoquées. Seule cette session reste connectée.", "Sessions révoquées", "success");
      },
      null,
      "Déconnexion des appareils",
      "warning"
    );
  });

  document.getElementById('btnAddCardModalBtn')?.addEventListener('click', () => {
    showTikiPrompt(
      "Entrez les 16 chiffres de votre nouvelle carte bancaire CMI / Visa :",
      "4821 0000 0000 9931",
      (cardNum) => {
        if (cardNum) {
          showTikiAlert("Carte bancaire enregistrée avec succès sous chiffrement 3D-Secure CMI.", "Moyen de paiement ajouté", "success");
        }
      },
      "Ajout de carte bancaire"
    );
  });

  // ==========================================================================
  // CONSOLE SUPER-ADMINISTRATION TIKI MAROC (SECTION 7 DU CAHIER DES CHARGES)
  // ==========================================================================

  // Basculement des sous-onglets Admin
  function switchAdminTab(tabId) {
    document.querySelectorAll('.admin-side-link').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.adminTab === tabId);
    });
    document.querySelectorAll('.admin-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });
  }
  window.switchAdminTab = switchAdminTab;

  document.querySelectorAll('.admin-side-link[data-admin-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchAdminTab(btn.dataset.adminTab);
    });
  });

  // Boutons de la barre supérieure Admin
  document.getElementById('btnAdminSwitchClient')?.addEventListener('click', () => {
    showView('view-client-dashboard');
  });

  document.getElementById('btnAdminLogout')?.addEventListener('click', handleLogout);

  document.getElementById('btnAdminExportReport')?.addEventListener('click', () => {
    alert("Export des données Tiki Maroc généré avec succès :\n• Fichier : rapport_financier_tiki_maroc_nov2026.csv\n• Données : GMV (2.48M MAD), Commissions, TVA collectée et reversements séquestre.");
  });

  document.getElementById('btnExportAuditLog')?.addEventListener('click', () => {
    alert("Journal d'audit légal immuable horodaté exporté avec succès (Format conforme CNDP / RGPD).");
  });

  // Helper pour ajouter une ligne dans le journal d'audit
  function appendAuditLog(event, details) {
    const tbody = document.getElementById('tbodyAuditLogs');
    if (!tbody) return;
    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR') + ' ' + now.toLocaleTimeString('fr-FR');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${dateStr}</td>
      <td><strong>admin@tiki.ma</strong> (Super-Admin)</td>
      <td><span class="admin-count-pill green">${event}</span></td>
      <td>${details}</td>
      <td><code>196.200.14.88 (Casa)</code></td>
    `;
    tbody.insertBefore(tr, tbody.firstChild);
  }

  // ==========================================================================
  // MODÉRATION CENTRALISÉE ADMIN (AUCUNE PUBLICATION SANS VALIDATION ADMIN)
  // ==========================================================================
  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  const MODERATION_STORAGE_KEY = 'tiki_moderation_queue_v1';
  let moderationQueue = [];

  const builtInModerationRecords = {
    '1': {
      id: '1',
      vertical: 'lodging',
      status: 'pending',
      providerName: 'Laila Chraibi (Hôte)',
      title: 'Riad Dar Bianca',
      city: 'Marrakech',
      district: 'Médina · Derb Sidi Bouloukate',
      type: 'Riad',
      price: 1800,
      guests: 8,
      docs: 'Titre foncier vérifié & Autorisation Maison d\'Hôtes',
      amenities: ['Piscine chauffée', 'Hammam traditionnel', 'Wifi haut débit', 'Climatisation', 'Rooftop panoramique'],
      description: '4 suites avec patio arboré, piscine chauffée et hammam traditionnel au cœur de Marrakech, à 4 min à pied de Jemaa el-Fna.',
      photo: 'https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=800&q=80',
      photos: [
        'https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1548013146-72479768bbaa?auto=format&fit=crop&w=800&q=80'
      ]
    },
    '2': {
      id: '2',
      vertical: 'car',
      status: 'pending',
      providerName: 'Casa Luxe Drive SARL',
      title: 'Range Rover Sport P400',
      category: 'Luxe & Prestige',
      transmission: 'Automatique',
      fuel: 'Hybride',
      airportHub: 'Casablanca CMN',
      airportDelivery: 'free',
      price: 2800,
      caution: 25000,
      plate: '88410-B-06',
      docs: 'Carte Grise, Assurance Tout Risque & Agrément Transport Touristique',
      amenities: ['Livraison Aéroport CMN Gratuite', 'GPS & Apple CarPlay', 'Caméra 360°', 'Sièges cuir chauffants'],
      description: 'SUV Hybride haut de gamme révisé en concession officielle. Livraison directe au Terminal Arrivées CMN incluse.',
      photo: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80',
      photos: [
        'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80'
      ]
    },
    '3': {
      id: '3',
      vertical: 'lodging',
      status: 'pending',
      providerName: 'Youssef Amrani',
      title: 'Villa Atlas Sun',
      city: 'Marrakech',
      district: 'Tahannaout / Route de l\'Ourika',
      type: 'Villa',
      price: 4500,
      guests: 10,
      docs: 'Permis d\'habiter & Attestation de classement touristique',
      amenities: ['Piscine chauffée 14m', 'Vue panoramique Toubkal', 'Jardin privé 2000m²', 'Cuisine équipée', 'Parking privé'],
      description: 'Villa contemporaine face aux sommets enneigés de l\'Atlas avec piscine chauffée, personnel de maison et grand jardin arboré.',
      photo: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
      photos: [
        'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80'
      ]
    },
    'online-riad-anour': {
      id: 'online-riad-anour',
      vertical: 'lodging',
      status: 'approved',
      providerName: 'Karim El Mansouri (Superhôte)',
      title: 'Riad Anour — Patio & fontaine',
      city: 'Marrakech',
      district: 'Médina · Bab Doukkala',
      type: 'Riad',
      price: 1200,
      guests: 8,
      docs: 'Bien certifié & classé Tiki Maroc',
      amenities: ['Wifi haut débit', 'Climatisation', 'Hammam', 'Rooftop', 'Cuisine équipée'],
      description: 'Riad authentique restauré avec zellige fassi et fontaine andalouse, en ligne depuis 2020 avec note moyenne 4,97.',
      photo: 'https://images.unsplash.com/photo-1548013146-72479768bbaa?auto=format&fit=crop&w=800&q=80',
      photos: ['https://images.unsplash.com/photo-1548013146-72479768bbaa?auto=format&fit=crop&w=800&q=80']
    },
    'online-porsche-cayenne': {
      id: 'online-porsche-cayenne',
      vertical: 'car',
      status: 'approved',
      providerName: 'Agadir Prestige Cars',
      title: 'Porsche Cayenne GTS Coupé',
      category: 'Luxe & Prestige',
      transmission: 'Automatique',
      fuel: 'Essence / Hybride',
      airportHub: 'Agadir AGA',
      airportDelivery: 'free',
      price: 3200,
      caution: 30000,
      plate: '71904-A-07',
      docs: 'Flotte agréée & Police d\'assurance Tiki Guard',
      amenities: ['Livraison Aéroport AGA Gratuite', 'Navigation GPS', 'CarPlay', 'Toit panoramique'],
      description: 'Coupé sportif Porsche Cayenne GTS disponible immédiatement à Agadir Al Massira et Taghazout.',
      photo: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
      photos: ['https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80']
    }
  };

  function normalizeCityKey(cityName) {
    return (cityName || 'marrakech')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split('&')[0]
      .trim();
  }

  function saveModerationQueue() {
    try {
      localStorage.setItem(MODERATION_STORAGE_KEY, JSON.stringify(moderationQueue));
    } catch (_) {
      try {
        const fallbackImg = (v) => v === 'car'
          ? 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80'
          : 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80';
        const compact = moderationQueue.map(r => {
          const safePhoto = (r.photo && r.photo.startsWith('data:') && r.photo.length > 100000) ? fallbackImg(r.vertical) : r.photo;
          return { ...r, photo: safePhoto, photos: [safePhoto] };
        });
        localStorage.setItem(MODERATION_STORAGE_KEY, JSON.stringify(compact));
      } catch (err) {
        console.warn('Moderation storage unavailable', err);
      }
    }
  }

  function publishRecordToTikiCatalog(rec) {
    if (!rec || typeof tikiData === 'undefined') return;
    const priceNum = parseInt(rec.price, 10) || 1000;

    if (rec.vertical === 'lodging') {
      if (tikiData.catalogLodgings.some(item => item.id === rec.id)) return;

      const propTypeLower = (rec.type || 'riad').toLowerCase();
      const validPropType = ['riad', 'villa', 'appartement', 'studio', 'maison'].includes(propTypeLower) ? propTypeLower : 'riad';
      const themeMap = {
        riad: { theme: 'terracotta', iconType: 'riad', arrKey: 'riads' },
        maison: { theme: 'terracotta', iconType: 'riad', arrKey: 'riads' },
        villa: { theme: 'emerald', iconType: 'palm', arrKey: 'villas' },
        appartement: { theme: 'blue', iconType: 'building', arrKey: 'appartements' },
        studio: { theme: 'blue', iconType: 'building', arrKey: 'appartements' }
      };
      const visual = themeMap[validPropType] || themeMap.riad;
      const locLabel = rec.district ? `${rec.city} (${rec.district})` : rec.city;
      const newItem = {
        id: rec.id,
        theme: visual.theme,
        iconType: visual.iconType,
        propertyType: validPropType,
        city: normalizeCityKey(rec.city),
        cityName: rec.city || 'Marrakech',
        type_fr: `${rec.type || 'Riad'} · ${locLabel}`,
        type_ar: `${rec.type || 'إقامة'} · ${rec.city || 'المغرب'}`,
        title_fr: rec.title,
        title_ar: rec.title,
        price: priceNum,
        unit_fr: 'MAD / nuit',
        unit_ar: 'درهم / ليلة',
        rating: '5,00',
        ratingVal: 5.0,
        reviewsCount: 1,
        chambres: Math.max(1, Math.ceil((parseInt(rec.guests, 10) || 4) / 2)),
        voyageurs: parseInt(rec.guests, 10) || 6,
        sdb: Math.max(1, Math.floor((parseInt(rec.guests, 10) || 4) / 2)),
        surface: 160,
        description: rec.description || `Hébergement vérifié et validé par l'équipe Tiki Maroc à ${locLabel}.`,
        amenities: ['clim', 'wifi', 'cuisine'],
        host: { name: rec.providerName || 'Karim El Mansouri', initials: 'KE', badge: 'Hôte Vérifié Admin' },
        image: rec.photo,
        cleaningFee: 150,
        serviceFee: 90
      };

      tikiData.catalogLodgings.unshift(newItem);
      tikiData.coupsDeCoeur.unshift(newItem);
      if (Array.isArray(tikiData[visual.arrKey])) {
        tikiData[visual.arrKey].unshift(newItem);
      }
    } else if (rec.vertical === 'car') {
      if (tikiData.catalogCars.some(item => item.id === rec.id)) return;

      const catRaw = rec.category || 'SUV & 4x4';
      const cats = ['all'];
      if (catRaw.toLowerCase().includes('suv')) cats.push('SUV & 4x4');
      else if (catRaw.toLowerCase().includes('luxe')) cats.push('Luxe & Prestige', 'Luxe & Premium');
      else cats.push('Économique', catRaw);

      const specsFr = `${rec.transmission || 'Automatique'} · ${rec.fuel || 'Diesel'} · ${rec.airportHub || 'Aéroport Maroc'}`;
      const newCar = {
        id: rec.id,
        theme: catRaw.toLowerCase().includes('luxe') ? 'car-dark' : 'car-blue',
        iconType: (rec.fuel || '').toLowerCase().includes('électrique') ? 'bolt' : 'car',
        brand: rec.title.split(' ')[0] || rec.title,
        model: rec.title.split(' ').slice(1).join(' ') || catRaw,
        type_fr: rec.title,
        type_ar: rec.title,
        title_fr: rec.title,
        title_ar: rec.title,
        specs_fr: specsFr,
        specs_ar: specsFr,
        price: priceNum,
        unit_fr: 'MAD / jour',
        unit_ar: 'درهم / يوم',
        rating: '5,00',
        category: catRaw,
        categories: cats,
        image: rec.photo,
        cleaningFee: 0,
        serviceFee: 50
      };

      tikiData.catalogCars.unshift(newCar);
      tikiData.voitures.unshift(newCar);
    }

    if (typeof renderAllCarousels === 'function') renderAllCarousels();
    if (typeof renderCatalogLodgings === 'function') renderCatalogLodgings();
    if (typeof renderCatalogCars === 'function') renderCatalogCars();
  }

  function getStatusMeta(status) {
    if (status === 'approved') {
      return { modStatus: 'online', pillClass: 'badge-status-pill green', adminText: 'En ligne ✓', hostText: 'Actif (Validé)', carText: 'Disponible (Validé)', hostDataStatus: 'actif' };
    }
    if (status === 'rejected') {
      return { modStatus: 'rejected', pillClass: 'admin-count-pill alert', adminText: 'Rejetée', hostText: 'Refusée Admin', carText: 'Refusée Admin', hostDataStatus: 'maintenance' };
    }
    return { modStatus: 'pending', pillClass: 'admin-count-pill alert', adminText: 'En attente', hostText: 'En attente Admin', carText: 'En attente Admin', hostDataStatus: 'attente' };
  }

  function renderAdminSubmissionRow(rec) {
    const tbody = document.getElementById('adminListingsTbody');
    if (!tbody) return;

    const meta = getStatusMeta(rec.status);
    let tr = tbody.querySelector(`tr[data-listing-id="${rec.id}"]`);
    if (!tr) {
      tr = document.createElement('tr');
      tr.id = `listingRow_${rec.id}`;
      tr.dataset.listingId = rec.id;
      tbody.prepend(tr);
    }
    tr.dataset.modStatus = meta.modStatus;

    const safeTitle = escapeHtml(rec.title);
    const safeCity = escapeHtml(rec.city);
    const safeDistrict = escapeHtml(rec.district);
    const safeStreet = escapeHtml(rec.street);
    const safeType = escapeHtml(rec.type);
    const safeCategory = escapeHtml(rec.category);
    const safePlate = escapeHtml(rec.plate);
    const safeHub = escapeHtml(rec.airportHub || 'Maroc');
    const safeProvider = escapeHtml(rec.providerName || 'Partenaire Tiki');
    const safeJsName = escapeHtml((rec.title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

    const verticalCity = rec.vertical === 'car'
      ? `Véhicule · ${safeHub}`
      : `Hébergement · ${safeCity}${safeDistrict ? ' (' + safeDistrict + ')' : ''}`;
    const subDetail = rec.vertical === 'car'
      ? `${safeCategory} · ${escapeHtml(rec.transmission)} · ${escapeHtml(rec.fuel)} (${safePlate})`
      : `${safeType} · ${safeStreet || safeDistrict || 'Localisation vérifiée'}`;
    const unitText = rec.vertical === 'car' ? '/ jour' : '/ nuit';
    const proofText = rec.vertical === 'car' ? 'Carte Grise & Agrément' : (rec.lat ? 'GPS & Titre foncier' : 'Dossier Hôte');

    const eyeSvg = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block; vertical-align:-2px; margin-right:3px;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    const viewBtn = `<button class="btn-admin-sm outline" onclick="inspectListingForApproval('${rec.id}')" title="Voir tous les détails et photos">${eyeSvg}Voir</button>`;
    const actionsHtml = rec.status === 'pending'
      ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${viewBtn}
          <button class="btn-admin-sm success" id="btnApproveListing${rec.id}" onclick="approveListingRow('${rec.id}', '${safeJsName}')">Valider & Publier</button>
          <button class="btn-admin-sm danger" onclick="rejectListingRow('${rec.id}', '${safeJsName}')">Refuser</button>
        </div>`
      : (rec.status === 'approved'
        ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">${viewBtn}<button class="btn-admin-sm success" disabled>Publiée en ligne</button></div>`
        : `<div style="display:flex; gap:6px; flex-wrap:wrap;">${viewBtn}<button class="btn-admin-sm danger" disabled>Refusée</button></div>`);

    tr.innerHTML = `
      <td>
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${escapeHtml(rec.photo)}" alt="${safeTitle}" style="width:44px; height:34px; border-radius:6px; object-fit:cover; border:1px solid #e2e8f0;">
          <div>
            <strong>${safeTitle}</strong>
            <span style="display:block; font-size:0.74rem; color:#64748b;">${subDetail}</span>
          </div>
        </div>
      </td>
      <td>${verticalCity}</td>
      <td>${safeProvider}</td>
      <td><strong>${escapeHtml(rec.price)} MAD</strong> ${unitText}</td>
      <td><span class="status-pill confirmed" style="font-size:0.7rem;">${proofText}</span></td>
      <td><span class="${meta.pillClass}" id="statusPillListing${rec.id}">${meta.adminText}</span></td>
      <td>${actionsHtml}</td>
    `;
  }

  function renderProviderSubmissionRow(rec) {
    const meta = getStatusMeta(rec.status);
    const safeTitle = escapeHtml(rec.title);
    const safeJsName = escapeHtml((rec.title || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

    if (rec.vertical === 'lodging') {
      const tbody = document.querySelector('#tableHostProperties tbody');
      if (!tbody) return;
      let tr = tbody.querySelector(`tr[data-listing-id="${rec.id}"]`);
      if (!tr) {
        tr = document.createElement('tr');
        tr.dataset.listingId = rec.id;
        tr.dataset.prop = rec.title;
        tbody.prepend(tr);
      }
      tr.dataset.status = meta.hostDataStatus;

      const safeDistrict = escapeHtml(rec.district);
      const safeStreet = escapeHtml(rec.street);
      const subLine = rec.status === 'rejected' && rec.rejectReason
        ? `<span style="color:#dc2626;">Motif : ${escapeHtml(rec.rejectReason)}</span>`
        : (rec.status === 'pending'
          ? 'En cours de vérification par l\'Admin Tiki.ma'
          : (safeDistrict ? safeDistrict + (safeStreet ? ' · ' + safeStreet : '') : 'Validée et visible en ligne'));
      const pillHtml = rec.status === 'approved'
        ? `<span class="badge-status-pill green">${meta.hostText}</span>`
        : (rec.status === 'rejected'
          ? `<span class="badge-status-pill" style="background:#fee2e2; color:#dc2626;">${meta.hostText}</span>`
          : `<span class="badge-status-pill orange">${meta.hostText}</span>`);

      tr.innerHTML = `
        <td class="font-bold">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${escapeHtml(rec.photo)}" alt="${safeTitle}" style="width:48px; height:38px; border-radius:8px; object-fit:cover; border:1px solid #e2e8f0;">
            <div>
              <div>${safeTitle}</div>
              <small style="color:var(--gray-500); font-weight:normal;">${subLine}</small>
            </div>
          </div>
        </td>
        <td>${escapeHtml(rec.city)}${safeDistrict ? '<br><small style="color:#64748b;">' + safeDistrict + '</small>' : ''}</td>
        <td>${escapeHtml(rec.type)}</td>
        <td class="font-bold">${escapeHtml(rec.price)}</td>
        <td>
          <button class="btn-table-cancel" onclick="openHostPhotosFor('${safeJsName}')" style="color:#1451f1; border-color:#bfdbfe; background:#eff6ff;">
            ${rec.photoCount || 1} photo${(rec.photoCount || 1) > 1 ? 's' : ''}
          </button>
        </td>
        <td>${pillHtml}</td>
        <td style="text-align:right;">
          <button class="btn-table-cancel" onclick="goToHostCalendar('${safeJsName}')">Calendrier</button>
          <button class="btn-table-cancel" onclick="goToHostPricing('${safeJsName}')">Tarifs</button>
          <button class="btn-table-cancel" onclick="hostEditProperty('${safeJsName}')">Modifier</button>
          <button class="btn-table-cancel" onclick="hostDeleteProperty('${safeJsName}', this)" style="color:#ef4444;">Supprimer</button>
        </td>
      `;
    } else if (rec.vertical === 'car') {
      const tbody = document.querySelector('#tableCarVehicles tbody');
      if (!tbody) return;
      let tr = tbody.querySelector(`tr[data-listing-id="${rec.id}"]`);
      if (!tr) {
        tr = document.createElement('tr');
        tr.dataset.listingId = rec.id;
        tr.dataset.cat = rec.category;
        tr.dataset.name = rec.title;
        tbody.prepend(tr);
      }
      tr.dataset.status = rec.status === 'approved' ? 'disponible' : 'attente';

      const pillHtml = rec.status === 'approved'
        ? `<span class="badge-status-pill green">${meta.carText}</span>`
        : (rec.status === 'rejected'
          ? `<span class="badge-status-pill" style="background:#fee2e2; color:#dc2626;">${meta.carText}</span>`
          : `<span class="badge-status-pill orange">${meta.carText}</span>`);

      const subInfo = rec.status === 'rejected' && rec.rejectReason
        ? `<div style="font-size:0.74rem; color:#dc2626; margin-top:2px;">Motif : ${escapeHtml(rec.rejectReason)}</div>`
        : (rec.airportBadgeHtml || '');

      tr.innerHTML = `
        <td class="font-bold">
          <div style="display:flex; align-items:center; gap:12px;">
            <img src="${escapeHtml(rec.photo)}" alt="${safeTitle}" style="width:54px; height:38px; border-radius:8px; object-fit:cover; border:1px solid #e2e8f0;">
            <div>
              <div>${safeTitle}</div>
              <small style="color:var(--gray-500); font-weight:normal;">${escapeHtml(rec.plate)} · ${escapeHtml(rec.airportHub)}</small>
              ${subInfo}
            </div>
          </div>
        </td>
        <td>${escapeHtml(rec.category)}</td>
        <td>${escapeHtml(rec.transmission)} · ${escapeHtml(rec.fuel)}</td>
        <td class="font-bold">${escapeHtml(rec.price)}</td>
        <td>${escapeHtml(rec.caution)} MAD</td>
        <td>0 km</td>
        <td>${pillHtml}</td>
        <td style="text-align:right;">
          <button class="btn-table-cancel" onclick="goToCarAvailability('${safeJsName}')">Dispo</button>
          <button class="btn-table-cancel" onclick="goToCarPricing('${safeJsName}')">Tarifs</button>
          <button class="btn-table-cancel" onclick="openCarDocsFor('${safeJsName}')">Papiers</button>
          <button class="btn-table-cancel" onclick="carEditVehicle('${safeJsName}')">Modifier</button>
          <button class="btn-table-cancel" onclick="carDeleteVehicle('${safeJsName}', this)" style="color:#ef4444;">Retirer</button>
        </td>
      `;
    }
  }

  function updateAdminModerationCounters() {
    const rows = Array.from(document.querySelectorAll('#adminListingsTbody tr'));
    let total = 0, pending = 0, online = 0;

    rows.forEach(r => {
      total++;
      if (!r.dataset.modStatus) {
        r.dataset.modStatus = r.querySelector('.alert') ? 'pending' : 'online';
      }
      if (r.dataset.modStatus === 'pending') pending++;
      else if (r.dataset.modStatus === 'online') online++;
    });

    const badge = document.getElementById('badgePendingListings');
    if (badge) badge.textContent = pending;

    const btnAll = document.getElementById('filterListingsAll');
    const btnPending = document.getElementById('filterListingsPending');
    const btnOnline = document.getElementById('filterListingsOnline');
    if (btnAll) btnAll.textContent = `Toutes (${total})`;
    if (btnPending) btnPending.textContent = `En attente (${pending})`;
    if (btnOnline) btnOnline.textContent = `En ligne (${online})`;
  }

  function submitListingForAdminApproval(record) {
    moderationQueue.unshift(record);
    saveModerationQueue();
    renderProviderSubmissionRow(record);
    renderAdminSubmissionRow(record);
    updateAdminModerationCounters();
  }

  function initModerationSystem() {
    try {
      const saved = localStorage.getItem(MODERATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) moderationQueue = parsed;
      }
    } catch (_) {
      moderationQueue = [];
    }

    moderationQueue.forEach(rec => {
      renderProviderSubmissionRow(rec);
      renderAdminSubmissionRow(rec);
      if (rec.status === 'approved') {
        publishRecordToTikiCatalog(rec);
      }
    });
    updateAdminModerationCounters();
  }

  window.closeAdminInspectModal = function() {
    const modal = document.getElementById('modalAdminInspectListing');
    if (modal) modal.style.display = 'none';
  };

  window.inspectListingForApproval = function(rowId) {
    const idStr = String(rowId);
    const rec = moderationQueue.find(r => r.id === idStr) || builtInModerationRecords[idStr];
    const modal = document.getElementById('modalAdminInspectListing');
    if (!rec || !modal) return;

    const isCar = rec.vertical === 'car';
    document.getElementById('inspectVerticalBadge').textContent = isCar ? 'Véhicule / Flotte Auto' : 'Hébergement Immobilier';
    document.getElementById('inspectListingTitle').textContent = rec.title || 'Annonce';
    document.getElementById('inspectListingProvider').textContent = `Soumis par : ${rec.providerName || 'Prestataire vérifié Tiki.ma'}`;

    const statusBadge = document.getElementById('inspectStatusBadge');
    const meta = getStatusMeta(rec.status || 'pending');
    statusBadge.className = meta.pillClass;
    statusBadge.textContent = rec.status === 'approved' ? 'En ligne (Validée)' : (rec.status === 'rejected' ? 'Refusée' : 'En attente de décision Admin');

    const gallery = (Array.isArray(rec.photos) && rec.photos.length > 0) ? rec.photos : [rec.photo];
    const mainImg = document.getElementById('inspectMainPhoto');
    const thumbStrip = document.getElementById('inspectThumbStrip');
    const photoCountEl = document.getElementById('inspectPhotoCount');
    if (mainImg) mainImg.src = gallery[0] || '';
    if (photoCountEl) photoCountEl.textContent = `${gallery.length} photo${gallery.length > 1 ? 's' : ''} fournie${gallery.length > 1 ? 's' : ''}`;

    if (thumbStrip) {
      thumbStrip.innerHTML = '';
      if (gallery.length > 1) {
        gallery.forEach((src, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.style.cssText = `width:74px; height:52px; padding:0; border-radius:8px; overflow:hidden; border:2px solid ${idx === 0 ? '#1451f1' : '#e2e8f0'}; cursor:pointer;`;
          const img = document.createElement('img');
          img.src = src;
          img.alt = `Photo ${idx + 1}`;
          img.style.cssText = 'width:100%; height:100%; object-fit:cover; display:block;';
          btn.appendChild(img);
          btn.onclick = () => {
            if (mainImg) mainImg.src = src;
            thumbStrip.querySelectorAll('button').forEach(b => { b.style.borderColor = '#e2e8f0'; });
            btn.style.borderColor = '#1451f1';
          };
          thumbStrip.appendChild(btn);
        });
      }
    }

    document.getElementById('inspectPriceValue').textContent = isCar ? `${rec.price} MAD / jour` : `${rec.price} MAD / nuit`;
    document.getElementById('inspectLocationValue').textContent = isCar
      ? `${rec.airportHub || 'Agence Maroc'} (${rec.airportDelivery === 'agency' ? 'Retrait agence' : 'Livraison Aéroport'})`
      : [rec.city, rec.district, rec.street, (rec.lat && rec.lng) ? `GPS ${rec.lat}, ${rec.lng}` : ''].filter(Boolean).join(' · ');
    document.getElementById('inspectSpecValue').textContent = isCar
      ? `${rec.category} · ${rec.transmission} · ${rec.fuel} | Immat : ${rec.plate} | Caution : ${rec.caution} MAD`
      : `${rec.type || 'Hébergement'} · Capacité max : ${rec.guests || 6} voyageurs`;
    document.getElementById('inspectDocsValue').textContent = rec.docs || (isCar
      ? 'Carte Grise, Assurance & Agrément soumis'
      : ((rec.lat && rec.lng) ? 'Localisation GPS & Dossier Hôte vérifiés' : 'Titre de propriété / Dossier Hôte'));

    const amenitiesWrap = document.getElementById('inspectAmenitiesWrap');
    if (amenitiesWrap) {
      amenitiesWrap.innerHTML = '';
      const items = Array.isArray(rec.amenities) && rec.amenities.length > 0
        ? rec.amenities
        : (isCar ? ['GPS & Navigation', 'Climatisation', 'Assurance Tiki Guard'] : ['Wifi haut débit', 'Climatisation', 'Cuisine équipée']);
      items.forEach(itemText => {
        const pill = document.createElement('span');
        pill.className = 'badge-status-pill blue';
        pill.style.cssText = 'font-size:0.75rem; padding:4px 10px;';
        pill.textContent = itemText;
        amenitiesWrap.appendChild(pill);
      });
    }

    document.getElementById('inspectListingDesc').textContent = rec.description || (isCar
      ? `Véhicule ${rec.title} (${rec.category}, ${rec.transmission} · ${rec.fuel}) proposé avec prise en charge à ${rec.airportHub || 'l\'aéroport'}.`
      : `Hébergement ${rec.type} situé à ${rec.city}${rec.district ? ' (' + rec.district + ')' : ''}, soumis pour validation Admin.`);

    const actionsWrap = document.getElementById('inspectDecisionActions');
    if (actionsWrap) {
      actionsWrap.innerHTML = '';
      if ((rec.status || 'pending') === 'pending') {
        const btnReject = document.createElement('button');
        btnReject.type = 'button';
        btnReject.className = 'btn-admin-sm danger';
        btnReject.style.cssText = 'padding:10px 18px; font-weight:700;';
        btnReject.textContent = 'Refuser l\'annonce';
        btnReject.onclick = () => {
          closeAdminInspectModal();
          rejectListingRow(idStr, rec.title);
        };

        const btnApprove = document.createElement('button');
        btnApprove.type = 'button';
        btnApprove.className = 'btn-confirm-booking';
        btnApprove.style.cssText = 'width:auto; padding:10px 22px; margin:0; font-size:0.9rem; font-weight:700; background:#059669;';
        btnApprove.textContent = 'Valider & Publier sur Tiki.ma';
        btnApprove.onclick = () => {
          closeAdminInspectModal();
          approveListingRow(idStr, rec.title);
        };

        actionsWrap.appendChild(btnReject);
        actionsWrap.appendChild(btnApprove);
      } else if (rec.status === 'approved') {
        const btnPublic = document.createElement('button');
        btnPublic.type = 'button';
        btnPublic.className = 'btn-confirm-booking';
        btnPublic.style.cssText = 'width:auto; padding:10px 20px; margin:0; font-size:0.88rem; font-weight:700;';
        btnPublic.textContent = isCar ? 'Voir dans Voitures' : 'Voir dans Logements';
        btnPublic.onclick = () => {
          closeAdminInspectModal();
          if (isCar) {
            showView('view-voitures');
            renderCatalogCars();
          } else {
            showView('view-logements');
            renderCatalogLodgings();
          }
        };
        actionsWrap.appendChild(btnPublic);
      } else if (rec.rejectReason) {
        const rejNote = document.createElement('span');
        rejNote.style.cssText = 'color:#dc2626; font-size:0.84rem; font-weight:700;';
        rejNote.textContent = `Rejetée — Motif : ${rec.rejectReason}`;
        actionsWrap.appendChild(rejNote);
      }
    }

    modal.style.display = 'flex';
  };

  window.approveListingRow = function(rowId, name) {
    const idStr = String(rowId);
    const pill = document.getElementById(`statusPillListing${idStr}`);
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'En ligne ✓';
    }
    const row = pill ? pill.closest('tr') : document.querySelector(`#adminListingsTbody tr[data-listing-id="${idStr}"]`);
    if (row) row.dataset.modStatus = 'online';

    const btnApprove = document.getElementById(`btnApproveListing${idStr}`);
    if (btnApprove) {
      btnApprove.textContent = 'Validé ✓';
      btnApprove.disabled = true;
    }

    const dynRecord = moderationQueue.find(r => r.id === idStr);
    if (dynRecord) {
      dynRecord.status = 'approved';
      saveModerationQueue();
      renderProviderSubmissionRow(dynRecord);
      renderAdminSubmissionRow(dynRecord);
      publishRecordToTikiCatalog(dynRecord);
    } else if (builtInModerationRecords[idStr]) {
      builtInModerationRecords[idStr].status = 'approved';
      publishRecordToTikiCatalog(builtInModerationRecords[idStr]);
    }

    updateAdminModerationCounters();
    appendAuditLog('LISTING_APPROVED', `Validation Admin et publication publique de "${name}" sur Tiki.ma.`);
    showTikiAlert(
      `Annonce "${name}" validée par l'Administrateur !\n\nElle est désormais publiée en ligne dans le catalogue public (Accueil, Logements / Voitures) et visible par tous les voyageurs.`,
      "Annonce validée & publiée",
      "success"
    );
  };

  window.rejectListingRow = function(rowId, name) {
    const idStr = String(rowId);
    showTikiPrompt(
      `Motif du refus pour l'annonce "${name}" :\n(Ex: Photos non conformes, titre de propriété manquant, etc.)`,
      "Photos de faible résolution ou justificatif manquant",
      (reason) => {
        if (!reason) return;
        const pill = document.getElementById(`statusPillListing${idStr}`);
        if (pill) {
          pill.className = 'admin-count-pill alert';
          pill.textContent = 'Rejetée';
        }
        const row = pill ? pill.closest('tr') : document.querySelector(`#adminListingsTbody tr[data-listing-id="${idStr}"]`);
        if (row) row.dataset.modStatus = 'rejected';

        const dynRecord = moderationQueue.find(r => r.id === idStr);
        if (dynRecord) {
          dynRecord.status = 'rejected';
          dynRecord.rejectReason = reason;
          saveModerationQueue();
          renderProviderSubmissionRow(dynRecord);
          renderAdminSubmissionRow(dynRecord);
        } else if (builtInModerationRecords[idStr]) {
          builtInModerationRecords[idStr].status = 'rejected';
          builtInModerationRecords[idStr].rejectReason = reason;
        }

        updateAdminModerationCounters();
        appendAuditLog('LISTING_REJECTED', `Rejet Admin de l'annonce "${name}" : "${reason}"`);
        showTikiAlert(
          `Annonce "${name}" refusée et non publiée.\nLe propriétaire a été notifié avec le motif : "${reason}".`,
          "Annonce refusée",
          "warning"
        );
      },
      "Refus d'annonce"
    );
  };

  // Filtrage des annonces dans le tableau Admin
  function applyAdminListingsFilter(mode, activeBtnId) {
    ['filterListingsAll', 'filterListingsPending', 'filterListingsOnline'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.classList.toggle('primary', id === activeBtnId);
        btn.classList.toggle('outline', id !== activeBtnId);
      }
    });
    document.querySelectorAll('#adminListingsTbody tr').forEach(r => {
      const st = r.dataset.modStatus || (r.querySelector('.alert') ? 'pending' : 'online');
      r.style.display = (mode === 'all' || st === mode) ? '' : 'none';
    });
  }
  document.getElementById('filterListingsAll')?.addEventListener('click', () => applyAdminListingsFilter('all', 'filterListingsAll'));
  document.getElementById('filterListingsPending')?.addEventListener('click', () => applyAdminListingsFilter('pending', 'filterListingsPending'));
  document.getElementById('filterListingsOnline')?.addEventListener('click', () => applyAdminListingsFilter('online', 'filterListingsOnline'));

  // Validation Fournisseurs & KYC
  let pendingKYCCount = 2;
  window.approveKYCRow = function(rowId, name) {
    const pill = document.getElementById(`kycPill${rowId}`);
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Validé & Agréé ✓';
    }
    const btn = rowId === 1 ? document.getElementById('btnApproveKYCAuto') : document.getElementById('btnApproveKYCImmo');
    if (btn) {
      btn.textContent = 'Agréé ✓';
      btn.disabled = true;
    }
    if (pendingKYCCount > 0) {
      pendingKYCCount--;
      const badge = document.getElementById('badgePendingKYC');
      if (badge) badge.textContent = pendingKYCCount;
    }
    appendAuditLog('KYC_APPROVED', `Validation juridique du dossier KYB/KYC de "${name}" (Agrément vérifié).`);
    alert(`Dossier juridique pour "${name}" validé avec succès !\nLe partenaire a désormais le statut de Fournisseur Agréé sur Tiki Maroc.`);
  };

  // Exécution Payout Reversement Hôte
  window.executePayout = function(rowId, name, amount) {
    showTikiConfirm(
      `Ordre de virement bancaire sous séquestre Tiki Guard :\n\n• Bénéficiaire : ${name}\n• Montant net : ${amount} MAD\n• Commission Tiki (15%) déjà déduite\n• Banque : Attijariwafa Bank\n\nConfirmer l'exécution du virement ?`,
      () => {
        const pill = document.getElementById(`payoutPill${rowId}`);
        if (pill) {
          pill.className = 'badge-status-pill green';
          pill.textContent = 'Virement Exécuté';
        }
        const btn = document.getElementById(`btnExecutePayout${rowId}`);
        if (btn) {
          btn.textContent = 'Virement Transmis';
          btn.style.background = '#059669';
          btn.disabled = true;
        }
        appendAuditLog('PAYOUT_EXECUTE', `Ordre de virement de ${amount} MAD exécuté vers ${name} (Ref: VIR-MAR-88301)`);
        showTikiAlert(`Virement bancaire de ${amount} MAD exécuté avec succès !\nRéférence de transaction : VIR-MAR-88301 (Télétransmis à Attijariwafa Bank).`, "Virement ordonné", "success");
      },
      null,
      "Ordre de virement Tiki Guard",
      "warning"
    );
  };

  // Arbitrage du Litige Tiki Guard (Modal)
  const modalAdminDispute = document.getElementById('modalAdminDispute');
  document.getElementById('btnTriggerDisputeModal')?.addEventListener('click', () => {
    modalAdminDispute?.classList.add('active');
  });
  document.getElementById('modalCloseAdminDispute')?.addEventListener('click', () => {
    modalAdminDispute?.classList.remove('active');
  });
  modalAdminDispute?.addEventListener('click', (e) => {
    if (e.target === modalAdminDispute) modalAdminDispute.classList.remove('active');
  });

  document.getElementById('formResolveDispute')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const resolution = document.getElementById('selectDisputeResolution').value;
    const reason = document.getElementById('txtDisputeReason').value;

    const pill = document.getElementById('pillDisputeStatus');
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Arbitré & Clôturé ✓';
    }
    const btn = document.getElementById('btnTriggerDisputeModal');
    if (btn) {
      btn.textContent = 'Litige Résolu ✓';
      btn.className = 'btn-admin-sm success';
      btn.disabled = true;
    }

    modalAdminDispute?.classList.remove('active');
    appendAuditLog('DISPUTE_ARBITRATED', `Litige #TK-8910 résolu (Décision: ${resolution}). Motif: "${reason}"`);
    alert(`Décision d'arbitrage Tiki Guard validée !\nLes fonds séquestrés ont été ventilés conformément à la décision. Notification envoyée aux deux parties.`);
  });



  // ==========================================================================
  // LOGIQUE DES TABLES CLIENTS (RECHERCHE, FILTRES, EXPORT CSV, ANNULATION)
  // ==========================================================================

  // Filtre Recherche & Statut pour Mes séjours
  function filterStaysTable() {
    const query = (document.getElementById('searchStaysInput')?.value || '').toLowerCase().trim();
    const status = document.getElementById('filterStaysStatus')?.value || 'all';
    document.querySelectorAll('#tableStays tbody tr').forEach(row => {
      const text = row.textContent.toLowerCase();
      const rowStatus = row.querySelector('.status-pill')?.textContent.trim() || '';
      const matchQuery = !query || text.includes(query);
      const matchStatus = status === 'all' || rowStatus === status;
      row.style.display = (matchQuery && matchStatus) ? '' : 'none';
    });
  }
  document.getElementById('searchStaysInput')?.addEventListener('input', filterStaysTable);
  document.getElementById('filterStaysStatus')?.addEventListener('change', filterStaysTable);

  // Filtre Recherche & Statut pour Mes locations auto
  function filterCarsTable() {
    const query = (document.getElementById('searchCarsInput')?.value || '').toLowerCase().trim();
    const status = document.getElementById('filterCarsStatus')?.value || 'all';
    document.querySelectorAll('#tableCars tbody tr').forEach(row => {
      const text = row.textContent.toLowerCase();
      const rowStatus = row.querySelector('.status-pill')?.textContent.trim() || '';
      const matchQuery = !query || text.includes(query);
      const matchStatus = status === 'all' || rowStatus === status;
      row.style.display = (matchQuery && matchStatus) ? '' : 'none';
    });
  }
  document.getElementById('searchCarsInput')?.addEventListener('input', filterCarsTable);
  document.getElementById('filterCarsStatus')?.addEventListener('change', filterCarsTable);

  // Filtre Recherche & Statut pour Paiements
  function filterPaymentsTable() {
    const query = (document.getElementById('searchPaymentsInput')?.value || '').toLowerCase().trim();
    const status = document.getElementById('filterPaymentsStatus')?.value || 'all';
    document.querySelectorAll('#tablePayments tbody tr').forEach(row => {
      const text = row.textContent.toLowerCase();
      const rowStatus = row.querySelector('.status-pill')?.textContent.trim() || '';
      const matchQuery = !query || text.includes(query);
      const matchStatus = status === 'all' || rowStatus === status;
      row.style.display = (matchQuery && matchStatus) ? '' : 'none';
    });
  }
  document.getElementById('searchPaymentsInput')?.addEventListener('input', filterPaymentsTable);
  document.getElementById('filterPaymentsStatus')?.addEventListener('change', filterPaymentsTable);

  // Exports CSV
  document.getElementById('btnExportStaysCSV')?.addEventListener('click', () => {
    alert("Export CSV généré avec succès :\n• Fichier : mes_sejours_tiki_maroc.csv\n• Données : 3 séjours (Marrakech, Agadir, Chefchaouen).");
  });
  document.getElementById('btnExportCarsCSV')?.addEventListener('click', () => {
    alert("Export CSV généré avec succès :\n• Fichier : mes_locations_auto_tiki_maroc.csv\n• Données : 2 véhicules (Dacia Duster 4x4, Toyota Land Cruiser).");
  });
  document.getElementById('btnExportPaymentsCSV')?.addEventListener('click', () => {
    alert("Export CSV des paiements généré avec succès :\n• Fichier : historique_paiements_tiki_maroc.csv\n• Total acquitté : 19 503 MAD.");
  });

  // Annulations directes
  window.cancelStayAction = function(name, rowId) {
    showTikiConfirm(
      `Voulez-vous vraiment annuler votre séjour à "${name}" ?\nConformément aux règles Tiki Guard, votre acompte vous sera intégralement recrédité.`,
      () => {
        const row = document.getElementById(rowId);
        if (row) {
          const pill = row.querySelector('.status-pill');
          if (pill) {
            pill.className = 'status-pill cancelled';
            pill.textContent = 'Annulé';
          }
          const actionCell = row.querySelector('td:last-child');
          if (actionCell) {
            actionCell.innerHTML = '<span style="font-size:0.75rem; color:#dc2626; font-weight:600;">Remboursement en cours</span>';
          }
        }
        showTikiAlert(`Votre séjour à "${name}" a été annulé avec succès.\nReçu de remboursement transmis par email.`);
      },
      null,
      "Annulation de séjour",
      "danger"
    );
  };

  window.cancelCarAction = function(name, rowId) {
    showTikiConfirm(
      `Voulez-vous annuler votre réservation pour "${name}" ?`,
      () => {
        const row = document.getElementById(rowId);
        if (row) {
          const pill = row.querySelector('.status-pill');
          if (pill) {
            pill.className = 'status-pill cancelled';
            pill.textContent = 'Annulé';
          }
          const actionCell = row.querySelector('td:last-child');
          if (actionCell) {
            actionCell.innerHTML = '<span style="font-size:0.75rem; color:#dc2626; font-weight:600;">Demande annulée</span>';
          }
        }
        showTikiAlert(`La réservation de "${name}" a bien été annulée.`);
      },
      null,
      "Annulation de location",
      "danger"
    );
  };

  // ==========================================================================
  // LOGIQUE DU DASHBOARD CONCIERGERIE IMMOBILIÈRE (KARIM - ESPACE HÔTE)
  // ==========================================================================
  
  // ==========================================================================
  // DASHBOARD HÔTE IMMOBILIER (GESTION ANNONCES, CALENDRIERS, TARIFS, DISPONIBILITÉS, PHOTOS, REVENUS)
  // ==========================================================================

  const hostState = {
    selectedProperty: 'Riad Anour Médina',
    properties: [
      {
        title: 'Riad Anour Médina',
        city: 'Marrakech',
        type: 'Riad',
        price: 1200,
        weekendPrice: 1380,
        cleaning: 350,
        status: 'actif',
        photosCount: 6,
        coverPhoto: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
        photos: [
          { url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80', title: 'Patio & Fontaine Médina', isCover: true },
          { url: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80', title: 'Suite Royale Lit King', isCover: false },
          { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80', title: 'Grand Salon Marocain', isCover: false },
          { url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80', title: 'Salle de bain en Tadelakt', isCover: false },
          { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80', title: 'Rooftop Vue Koutoubia', isCover: false },
          { url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80', title: 'Petit déjeuner beldi', isCover: false }
        ],
        calendarDays: {
          1: { status: 'open', price: 1200 },
          2: { status: 'open', price: 1200 },
          3: { status: 'open', price: 1200 },
          4: { status: 'open', price: 1200 },
          5: { status: 'open', price: 1200 },
          6: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          7: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          8: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          9: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          10: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          11: { status: 'booked', price: 1200, guest: 'Sophie Martin' },
          12: { status: 'open', price: 1200 },
          13: { status: 'open', price: 1200 },
          14: { status: 'open', price: 1200 },
          15: { status: 'open', price: 1200 },
          16: { status: 'open', price: 1200 },
          17: { status: 'open', price: 1200 },
          18: { status: 'open', price: 1200 },
          19: { status: 'open', price: 1200 },
          20: { status: 'blocked', price: 1200, reason: 'Travaux entretien' },
          21: { status: 'blocked', price: 1200, reason: 'Travaux entretien' },
          22: { status: 'open', price: 1200 },
          23: { status: 'open', price: 1200 },
          24: { status: 'open', price: 1200 },
          25: { status: 'open', price: 1200 },
          26: { status: 'booked', price: 1200, guest: 'Maria Fernandez' },
          27: { status: 'booked', price: 1200, guest: 'Maria Fernandez' },
          28: { status: 'booked', price: 1200, guest: 'Maria Fernandez' },
          29: { status: 'booked', price: 1200, guest: 'Maria Fernandez' },
          30: { status: 'booked', price: 1200, guest: 'Maria Fernandez' }
        }
      },
      {
        title: 'Villa Palmeraie & Piscine',
        city: 'Agadir',
        type: 'Villa',
        price: 2800,
        weekendPrice: 3220,
        cleaning: 500,
        status: 'actif',
        photosCount: 8,
        coverPhoto: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=600&q=80',
        photos: [
          { url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=600&q=80', title: 'Piscine & Jardin Palmeraie', isCover: true },
          { url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=80', title: 'Façade extérieure moderne', isCover: false },
          { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80', title: 'Grand séjour ouvert', isCover: false }
        ],
        calendarDays: {}
      },
      {
        title: 'Penthouse Lusail Gauthier',
        city: 'Casablanca',
        type: 'Appartement',
        price: 950,
        weekendPrice: 1050,
        cleaning: 250,
        status: 'actif',
        photosCount: 5,
        coverPhoto: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80',
        photos: [
          { url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=80', title: 'Salon panoramique Gauthier', isCover: true }
        ],
        calendarDays: {}
      },
      {
        title: 'Maison Bleue Fès',
        city: 'Fès',
        type: 'Riad',
        price: 880,
        weekendPrice: 980,
        cleaning: 200,
        status: 'maintenance',
        photosCount: 4,
        coverPhoto: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80',
        photos: [
          { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80', title: 'Patio en Zellige bleu', isCover: true }
        ],
        calendarDays: {}
      },
      {
        title: 'Riad Mogador Essaouira',
        city: 'Essaouira',
        type: 'Riad',
        price: 980,
        weekendPrice: 1100,
        cleaning: 300,
        status: 'actif',
        photosCount: 5,
        coverPhoto: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80',
        photos: [
          { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80', title: 'Terrasse vue sur l\'Océan', isCover: true }
        ],
        calendarDays: {}
      }
    ]
  };

  // --- NAVIGATION ENTRE LES ONGLETS HÔTE ---
  function switchHostTab(tabId) {
    document.querySelectorAll('[data-host-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.hostTab === tabId);
    });
    document.querySelectorAll('#view-host-dashboard .dash-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });

    const hostTitle = document.getElementById('hostGreetingTitle');
    const hostSub = document.getElementById('hostGreetingSub');
    if (hostTitle) {
      const titles = {
        'host-pane-overview': 'Bonjour, Karim',
        'host-pane-properties': 'Mes annonces de logements',
        'host-pane-calendar': 'Calendriers & Disponibilités',
        'host-pane-pricing': 'Tarifs & Saisonnalité',
        'host-pane-bookings': 'Réservations de logements',
        'host-pane-photos': 'Photos & Galerie du bien',
        'host-pane-finances': 'Revenus & Versements',
        'host-pane-interventions': 'Interventions & Ménage',
        'host-pane-messages': 'Messagerie Voyageurs',
        'host-pane-settings': 'Paramètres Hôte',
        'host-pane-crm': 'Mini CRM Voyageurs & Fiches DGSN'
      };
      hostTitle.textContent = titles[tabId] || 'Bonjour, Karim';
    }

    if (tabId === 'host-pane-calendar') {
      renderHostCalendarGrid();
    }
  }

  // --- RENDU DU CALENDRIER INTERACTIF DU MOIS ---
  function renderHostCalendarGrid() {
    const grid = document.getElementById('hostCalGridDays');
    if (!grid) return;

    const prop = hostState.properties.find(p => p.title === hostState.selectedProperty) || hostState.properties[0];
    const basePrice = prop.price || 1200;

    let html = '';
    // 30 jours de Novembre 2026
    for (let day = 1; day <= 30; day++) {
      let dayData = (prop.calendarDays && prop.calendarDays[day]) ? prop.calendarDays[day] : null;
      let status = 'open';
      let price = basePrice;
      let subtitle = 'Libre';

      // Week-end (Vendredi / Samedi)
      const dayOfWeek = (day + 5) % 7; // Nov 1 = Dimanche
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        price = Math.round(basePrice * 1.15);
      }

      if (dayData) {
        status = dayData.status || 'open';
        if (dayData.price) price = dayData.price;
        if (status === 'booked') subtitle = dayData.guest || 'Réservé';
        if (status === 'blocked') subtitle = dayData.reason || 'Bloqué';
      }

      html += `
        <div class="host-cal-day ${status}" data-day="${day}" onclick="handleHostCalDayClick(${day})">
          <div style="display:flex; justify-content:space-between; align-items:flex-start;">
            <span class="host-cal-day-num">${day < 10 ? '0' + day : day}</span>
            <span class="host-cal-day-status-pill">${subtitle}</span>
          </div>
          <div class="host-cal-day-price">${price} MAD</div>
        </div>
      `;
    }
    grid.innerHTML = html;
  }

  window.handleHostCalDayClick = function(day) {
    const prop = hostState.properties.find(p => p.title === hostState.selectedProperty) || hostState.properties[0];
    if (!prop.calendarDays) prop.calendarDays = {};
    const cur = prop.calendarDays[day] ? prop.calendarDays[day].status : 'open';

    if (cur === 'booked') {
      const guest = prop.calendarDays[day].guest || 'Voyageur';
      showTikiAlert(`Cette date (${day} Novembre) est déjà réservée par ${guest}.
Pour modifier un séjour confirmé, rendez-vous dans l'onglet Réservations.`, "Date réservée", "info");
      return;
    }

    if (cur === 'open' || !cur) {
      showTikiConfirm(
        `Voulez-vous bloquer la journée du ${day} Novembre pour ${prop.title} ?
Ce jour ne sera plus disponible à la réservation sur Tiki.ma.`,
        () => {
          prop.calendarDays[day] = { status: 'blocked', reason: 'Bloqué hôte', price: prop.price };
          renderHostCalendarGrid();
          showTikiToast(`Date du ${day} nov. bloquée avec succès`, "warning");
        },
        null,
        "Bloquer cette date"
      );
    } else {
      showTikiConfirm(
        `Voulez-vous débloquer la journée du ${day} Novembre et la rouvrir aux réservations ?`,
        () => {
          prop.calendarDays[day] = { status: 'open', price: prop.price };
          renderHostCalendarGrid();
          showTikiToast(`Date du ${day} nov. rouverte à la location !`, "success");
        },
        null,
        "Ouvrir cette date"
      );
    }
  };

  window.updateHostCalendarView = function() {
    const select = document.getElementById('hostCalPropertySelect');
    if (select) {
      hostState.selectedProperty = select.value;
      renderHostCalendarGrid();
      showTikiToast(`Calendrier chargé pour : ${select.value}`, "info");
    }
  };

  window.hostCalendarPrevMonth = function() {
    showTikiToast("Affichage d'Octobre 2026 (historique archivé)", "info");
  };

  window.hostCalendarNextMonth = function() {
    showTikiToast("Affichage de Décembre 2026 (ouvert aux réservations)", "info");
  };

  window.blockPeriodPrompt = function() {
    showTikiPrompt(
      "Indiquez la plage de dates à bloquer (Ex: 24 nov au 28 nov) :",
      "24 nov au 28 nov",
      (val) => {
        if (val) {
          showTikiAlert(`La période "${val}" a été bloquée avec succès sur votre calendrier Tiki.`, "Dates bloquées", "warning");
        }
      },
      "Bloquer une période"
    );
  };

  window.executeBlockDates = function() {
    const start = document.getElementById('blockDateStart')?.value || '2026-11-20';
    const end = document.getElementById('blockDateEnd')?.value || '2026-11-24';
    const reason = document.getElementById('blockReason')?.value || 'Usage privé';
    showTikiAlert(`Les dates du ${start} au ${end} ont été bloquées pour le motif : "${reason}".`, "Disponibilités mises à jour", "success");
    renderHostCalendarGrid();
  };

  window.syncIcalModal = function() {
    showTikiAlert(
      "Votre lien de synchronisation iCal :\nhttps://tiki.ma/api/ical/sync/host-4921-riad-anour.ics\n\nCopiez cette URL dans Airbnb, Booking.com ou Google Calendar pour synchroniser automatiquement les dates réservées.",
      "Synchronisation iCal",
      "info"
    );
  };

  window.copyIcalLink = function() {
    const input = document.getElementById('inputIcalLink');
    if (input) {
      navigator.clipboard?.writeText(input.value);
      showTikiToast("Lien iCal copié dans le presse-papiers !", "success");
    }
  };

  window.importIcalCalendar = function() {
    const input = document.getElementById('inputImportIcal');
    if (input && input.value) {
      showTikiAlert(`Le calendrier externe a été importé avec succès !\nTiki vérifiera les dates bloquées toutes les 15 minutes.`, "Synchronisation active", "success");
      input.value = '';
    } else {
      showTikiToast("Veuillez saisir une URL valide de fichier .ics", "warning");
    }
  };

  // --- SAUTS RAPIDES DEPUIS LA LISTE DES BIENS ---
  window.goToHostCalendar = function(propertyName) {
    hostState.selectedProperty = propertyName;
    const select = document.getElementById('hostCalPropertySelect');
    if (select) select.value = propertyName;
    switchHostTab('host-pane-calendar');
  };

  window.goToHostPricing = function(propertyName) {
    hostState.selectedProperty = propertyName;
    const select = document.getElementById('hostPricingPropertySelect');
    if (select) select.value = propertyName;
    switchHostTab('host-pane-pricing');
  };

  // --- GESTION DES TARIFS & SAISONNALITÉ ---
  window.updateHostPricingView = function() {
    const select = document.getElementById('hostPricingPropertySelect');
    if (!select) return;
    const prop = hostState.properties.find(p => p.title === select.value);
    if (prop) {
      document.getElementById('pricingBasePrice').value = prop.price;
      document.getElementById('pricingCleaningFee').value = prop.cleaning || 350;
      showTikiToast(`Tarifs chargés pour : ${prop.title}`, "info");
    }
  };

  window.saveAllPricingSettings = function() {
    const price = document.getElementById('pricingBasePrice')?.value || '1200';
    const cleaning = document.getElementById('pricingCleaningFee')?.value || '350';
    const surcharge = document.getElementById('pricingWeekendSurcharge')?.value || '15';
    showTikiAlert(
      `Vos conditions tarifaires ont été enregistrées avec succès :\n- Prix standard : ${price} MAD / nuit\n- Majoration week-end : +${surcharge}%\n- Frais de ménage : ${cleaning} MAD`,
      "Tarifs mis à jour",
      "success"
    );
  };

  window.addSeasonRulePrompt = function() {
    showTikiPrompt(
      "Nom et dates de la période spéciale (Ex: Ramadan & Aïd - +20%) :",
      "Ramadan & Fêtes de l'Aïd",
      (val) => {
        if (val) {
          const list = document.getElementById('listSeasonRules');
          if (list) {
            const div = document.createElement('div');
            div.style = 'display:flex; align-items:center; justify-content:space-between; padding:10px 12px; border:1px solid #e2e8f0; border-radius:10px; background:#fff;';
            div.innerHTML = `
              <div>
                <div style="font-weight:700; font-size:0.88rem; color:#0f172a;">${val}</div>
                <small style="color:var(--gray-500);">Période haute saison · +20%</small>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-weight:800; color:#1451f1; font-size:0.95rem;">1 440 MAD</span>
                <span class="badge-status-pill green">Actif</span>
              </div>
            `;
            list.prepend(div);
          }
          showTikiAlert(`La règle saisonnière "${val}" a été ajoutée et appliquée au calendrier.`, "Règle enregistrée", "success");
        }
      },
      "Ajouter une saison"
    );
  };

  // --- GESTION DES PHOTOS DU BIEN ---
  window.openHostPhotosFor = function(propertyName) {
    hostState.selectedProperty = propertyName;
    const select = document.getElementById('hostPhotoPropertySelect');
    if (select) select.value = propertyName;
    switchHostTab('host-pane-photos');
  };

  window.updateHostPhotosView = function() {
    const select = document.getElementById('hostPhotoPropertySelect');
    if (select) {
      hostState.selectedProperty = select.value;
      showTikiToast(`Galerie photos chargée pour : ${select.value}`, "info");
    }
  };

  function appendHostGalleryPhotoCard(src, labelText) {
    const grid = document.getElementById('hostPhotosGalleryGrid');
    if (!grid) return;
    const card = document.createElement('div');
    card.className = 'host-photo-card';
    card.innerHTML = `
      <img src="${src}" alt="${labelText}">
      <div class="host-photo-info">
        <strong>${labelText}</strong>
        <div class="host-photo-actions">
          <button class="btn-table-cancel" onclick="setAsCoverPhoto(this)" style="font-size:0.75rem; padding:3px 8px;">Mettre en couverture</button>
          <button class="btn-table-cancel" onclick="deleteHostPhoto(this)" style="color:#ef4444; padding:3px 8px; font-size:0.75rem;">Supprimer</button>
        </div>
      </div>
    `;
    grid.insertBefore(card, grid.lastElementChild);
  }

  window.handleHostGalleryLocalUpload = function(fileList) {
    const files = Array.from(fileList || []).filter(f => f.type && f.type.startsWith('image/'));
    if (!files.length) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          appendHostGalleryPhotoCard(ev.target.result, file.name);
        }
      };
      reader.readAsDataURL(file);
    });
    showTikiToast(`${files.length} photo(s) locale(s) ajoutée(s) à votre galerie !`, "success");
  };

  window.openAddPhotoPrompt = function() {
    const fileInput = document.getElementById('hostGalleryLocalFileInput');
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
      return;
    }
    showTikiPrompt(
      "Collez l'URL de la nouvelle photo HD pour votre logement :",
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80",
      (url) => {
        if (url) {
          appendHostGalleryPhotoCard(url, 'Photo ajoutée récemment');
          showTikiAlert("Votre nouvelle photo a été ajoutée à la galerie avec succès !", "Photo ajoutée", "success");
        }
      },
      "Ajouter une photo"
    );
  };

  window.setAsCoverPhoto = function(btn) {
    document.querySelectorAll('.host-photo-badge-cover').forEach(el => el.remove());
    const card = btn.closest('.host-photo-card');
    if (card) {
      const badge = document.createElement('span');
      badge.className = 'host-photo-badge-cover';
      badge.textContent = 'Couverture principale';
      card.prepend(badge);
      showTikiToast("Photo de couverture principale mise à jour !", "success");
    }
  };

  window.deleteHostPhoto = function(btn) {
    showTikiConfirm(
      "Êtes-vous sûr de vouloir retirer cette photo de la galerie de votre logement ?",
      () => {
        btn.closest('.host-photo-card')?.remove();
        showTikiToast("Photo supprimée", "warning");
      },
      null,
      "Supprimer la photo",
      "danger"
    );
  };

  // --- ACTIONS RÉSERVATIONS HÔTE IMMOBILIER ---
  window.hostAcceptBooking = function(ref, btn) {
    const row = btn.closest('tr');
    const pill = row?.querySelector('.badge-status-pill');
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Confirmé';
    }
    btn.parentElement.innerHTML = `
      <button class="btn-table-cancel" onclick="viewHostBookingDetail('${ref}')">Détails</button>
      <button class="btn-table-cancel" onclick="openHostChatWith('Voyageur')">Contacter</button>
    `;
    showTikiAlert(
      `Félicitations ! La réservation ${ref} a été acceptée avec succès.\n\n- Le voyageur a été notifié par email et WhatsApp.\n- L'acompte de 30% a été sécurisé sur le compte séquestre CMI.\n- Les dates correspondantes ont été bloquées sur votre calendrier.`,
      "Réservation confirmée",
      "success"
    );
  };

  window.hostRefuseBooking = function(ref, btn) {
    showTikiPrompt(
      `Indiquez le motif du refus pour la réservation ${ref} :`,
      "Indisponibilité imprévue pour cause d'entretien",
      (reason) => {
        if (reason) {
          const row = btn.closest('tr');
          const pill = row?.querySelector('.badge-status-pill');
          if (pill) {
            pill.className = 'badge-status-pill red';
            pill.textContent = 'Refusé';
          }
          btn.parentElement.innerHTML = `<span style="font-size:0.8rem; color:#ef4444; font-weight:600;">Refusé</span>`;
          showTikiAlert(
            `La réservation ${ref} a été refusée.\nLe voyageur a été remboursé immédiatement et sans frais.`,
            "Réservation refusée",
            "warning"
          );
        }
      },
      "Refuser la réservation"
    );
  };

  window.viewHostBookingDetail = function(ref) {
    showTikiAlert(
      `Dossier Voyageur ${ref} :\n- Logement : Riad Anour Médina\n- Arrivée : 26 nov. 2026 à partir de 15h00\n- Départ : 01 déc. 2026 avant 11h00\n- Voyageurs : 2 adultes (Maria Fernandez - Madrid)\n- Téléphone : +34 612 345 678\n- Règlement : Acompte 30% perçu (1 800 MAD) · Solde de 4 200 MAD exigible à l'arrivée.`,
      `Détails réservation ${ref}`,
      "info"
    );
  };

  window.openHostChatWith = function(guestName) {
    switchHostTab('host-pane-messages');
    showTikiToast(`Discussion ouverte avec ${guestName}`, "info");
  };

  window.hostCancelBooking = function(ref, btn) {
    showTikiConfirm(
      `Êtes-vous certain de vouloir annuler la réservation ${ref} ?\nConformément aux règles de protection Tiki, cette annulation peut impacter votre statut de Superhôte.`,
      () => {
        const row = btn.closest('tr');
        const pill = row?.querySelector('.badge-status-pill');
        if (pill) {
          pill.className = 'badge-status-pill red';
          pill.textContent = 'Annulé';
        }
        showTikiAlert(`La réservation ${ref} a été annulée.`, "Réservation annulée", "warning");
      },
      null,
      "Annuler la réservation",
      "danger"
    );
  };

  window.openHostManualBookingModal = function() {
    showTikiPrompt(
      "Nom complet du voyageur pour réservation directe :",
      "Karim Tazi",
      (name) => {
        if (name) {
          showTikiAlert(`Réservation manuelle créée pour ${name} ! Les dates ont été réservées sur votre calendrier.`, "Réservation créée", "success");
        }
      },
      "Nouvelle réservation directe"
    );
  };

  // --- CRÉATION D'ANNONCE DE LOGEMENT & SÉLECTEUR GPS MAP (WIZARD COMPLET) ---
  const MOROCCO_GPS_HUBS = {
    Marrakech:   { lat: 31.6358, lng: -8.0102, district: 'Guéliz', street: 'Avenue Mohammed V' },
    Agadir:      { lat: 30.4220, lng: -9.6105, district: "Baie d'Agadir / Marina", street: 'Boulevard du 20 Août' },
    Casablanca:  { lat: 33.5955, lng: -7.6695, district: 'Anfa / Ain Diab', street: 'Boulevard de la Corniche' },
    Tanger:      { lat: 35.7755, lng: -5.7775, district: 'Malabata', street: 'Avenue Mohammed VI' },
    Rabat:       { lat: 33.9985, lng: -6.8498, district: 'Agdal', street: 'Avenue Fal Ould Oumeir' },
    Essaouira:   { lat: 31.5131, lng: -9.7700, district: 'Médina', street: "Avenue de l'Istiqlal" },
    'Fès':       { lat: 34.0616, lng: -4.9825, district: 'Batha / Médina', street: 'Talaa Kebira' },
    Chefchaouen: { lat: 35.1688, lng: -5.2636, district: 'Médina Bleue', street: 'Place Outa El Hammam' }
  };

  let propGpsMapInstance = null;
  let propGpsMarker = null;
  let currentGpsCoords = { lat: 31.6358, lng: -8.0102 };

  const localPhotoUploaders = {
    prop: {
      dropzoneId: 'propPhotoDropzone',
      inputId: 'newPropPhotoFiles',
      gridId: 'propPhotoPreviewGrid',
      countId: 'propPhotoCountLabel',
      urlInputId: 'newPropPhotoUrl',
      coverLabel: 'Couverture',
      items: []
    },
    car: {
      dropzoneId: 'carPhotoDropzone',
      inputId: 'newCarPhotoFiles',
      gridId: 'carPhotoPreviewGrid',
      countId: 'carPhotoCountLabel',
      urlInputId: 'newCarPhotoUrl',
      coverLabel: 'Principale',
      items: []
    }
  };

  function initLocalPhotoDropzone(key) {
    const cfg = localPhotoUploaders[key];
    const dropzone = cfg ? document.getElementById(cfg.dropzoneId) : null;
    if (!dropzone || dropzone.dataset.bound === 'true') return;
    dropzone.dataset.bound = 'true';

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer?.files?.length) {
        handleLocalPhotoFiles(key, e.dataTransfer.files);
      }
    });
  }

  function renderLocalPhotoPreviews(key) {
    const cfg = localPhotoUploaders[key];
    if (!cfg) return;
    const grid = document.getElementById(cfg.gridId);
    const countLabel = document.getElementById(cfg.countId);
    if (!grid) return;

    grid.innerHTML = '';
    if (cfg.items.length === 0) {
      grid.style.display = 'none';
      if (countLabel) countLabel.textContent = 'JPG, PNG, WEBP · Multi-photos';
      return;
    }

    grid.style.display = 'flex';
    if (countLabel) {
      const n = cfg.items.length;
      countLabel.textContent = `${n} photo${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''} (cliquez pour ${cfg.coverLabel.toLowerCase()})`;
    }

    cfg.items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'car-photo-thumb-card' + (idx === 0 ? ' is-cover' : '');
      card.title = idx === 0 ? `Photo ${cfg.coverLabel.toLowerCase()}` : `Définir comme ${cfg.coverLabel.toLowerCase()}`;
      card.onclick = () => {
        if (idx <= 0) return;
        const [selected] = cfg.items.splice(idx, 1);
        cfg.items.unshift(selected);
        renderLocalPhotoPreviews(key);
      };

      const img = document.createElement('img');
      img.src = item.dataUrl;
      img.alt = item.name;
      card.appendChild(img);

      if (idx === 0) {
        const badge = document.createElement('span');
        badge.className = 'car-photo-cover-badge';
        badge.textContent = cfg.coverLabel;
        card.appendChild(badge);
      }

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'car-photo-thumb-remove';
      removeBtn.setAttribute('aria-label', 'Supprimer la photo');
      removeBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
      removeBtn.onclick = (e) => {
        e.stopPropagation();
        cfg.items.splice(idx, 1);
        renderLocalPhotoPreviews(key);
      };
      card.appendChild(removeBtn);

      grid.appendChild(card);
    });
  }

  function handleLocalPhotoFiles(key, fileList) {
    const cfg = localPhotoUploaders[key];
    if (!cfg) return;
    const files = Array.from(fileList || []).filter(f => f.type && f.type.startsWith('image/'));
    if (!files.length) return;

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          cfg.items.push({ name: file.name, dataUrl: ev.target.result });
          renderLocalPhotoPreviews(key);
        }
      };
      reader.readAsDataURL(file);
    });
  }
  window.handleLocalPhotoFiles = handleLocalPhotoFiles;

  function toggleLocalPhotoUrlFallback(key) {
    const cfg = localPhotoUploaders[key];
    const urlInput = cfg ? document.getElementById(cfg.urlInputId) : null;
    if (!urlInput) return;
    const isHidden = urlInput.style.display === 'none' || !urlInput.style.display;
    urlInput.style.display = isHidden ? 'block' : 'none';
    if (isHidden) urlInput.focus();
  }
  window.toggleLocalPhotoUrlFallback = toggleLocalPhotoUrlFallback;

  function resetLocalPhotoUploader(key) {
    const cfg = localPhotoUploaders[key];
    if (!cfg) return;
    cfg.items = [];
    const fileInput = document.getElementById(cfg.inputId);
    if (fileInput) fileInput.value = '';
    const urlInput = document.getElementById(cfg.urlInputId);
    if (urlInput) {
      urlInput.value = '';
      urlInput.style.display = 'none';
    }
    renderLocalPhotoPreviews(key);
    initLocalPhotoDropzone(key);
  }

  function getLocalPhotoSubmission(key, defaultUrl) {
    const cfg = localPhotoUploaders[key];
    const fallbackUrl = cfg ? document.getElementById(cfg.urlInputId)?.value?.trim() : '';
    const localCount = cfg ? cfg.items.length : 0;
    const primaryUrl = (localCount > 0 ? cfg.items[0].dataUrl : '') || fallbackUrl || defaultUrl;
    const photos = localCount > 0 ? cfg.items.map(i => i.dataUrl) : [primaryUrl];
    const summary = localCount > 0
      ? `${localCount} photo${localCount > 1 ? 's' : ''} locale${localCount > 1 ? 's' : ''}`
      : (fallbackUrl ? 'URL externe' : 'Photo par défaut');
    return { primaryUrl, photos, summary, count: localCount || 1 };
  }

  function collectCheckedLabels(containerSelector) {
    return Array.from(document.querySelectorAll(`${containerSelector} input[type="checkbox"]:checked`))
      .map(cb => cb.closest('label')?.textContent?.trim() || cb.value)
      .filter(Boolean);
  }

  window.openHostAddPropertyModal = function() {
    const modal = document.getElementById('modalHostAddProperty');
    if (modal) {
      resetLocalPhotoUploader('prop');
      modal.style.display = 'flex';
      if (typeof initAllCustomSelects === 'function') initAllCustomSelects();
    }
  };

  window.closeHostAddPropertyModal = function() {
    const modal = document.getElementById('modalHostAddProperty');
    if (modal) modal.style.display = 'none';
  };

  function renderOfflineFallbackGpsMap(lat, lng) {
    const container = document.getElementById('propGpsMapCanvas');
    if (!container) return;
    container.innerHTML = `
      <div id="fallbackMapSurface" style="width:100%; height:100%; position:relative; cursor:crosshair; background:
        linear-gradient(to right, rgba(203,213,225,0.45) 1px, transparent 1px) 0 0 / 32px 32px,
        linear-gradient(to bottom, rgba(203,213,225,0.45) 1px, transparent 1px) 0 0 / 32px 32px,
        radial-gradient(circle at 50% 45%, #eff6ff 0%, #e2e8f0 100%);">
        <div style="position:absolute; top:10px; left:10px; background:rgba(255,255,255,0.92); padding:5px 10px; border-radius:8px; font-size:0.74rem; font-weight:700; color:#334155; border:1px solid #cbd5e1;">
          Carte interactive Maroc — Cliquez pour placer le repère GPS
        </div>
        <div id="fallbackMapPin" style="position:absolute; left:50%; top:50%; transform:translate(-50%, -100%); pointer-events:none;">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="#1451f1" stroke="#ffffff" stroke-width="1.8">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3" fill="#ffffff"></circle>
          </svg>
        </div>
      </div>
    `;
    const surface = document.getElementById('fallbackMapSurface');
    const pin = document.getElementById('fallbackMapPin');
    if (surface && pin) {
      surface.addEventListener('click', (ev) => {
        const rect = surface.getBoundingClientRect();
        const rx = (ev.clientX - rect.left) / rect.width;
        const ry = (ev.clientY - rect.top) / rect.height;
        pin.style.left = `${(rx * 100).toFixed(1)}%`;
        pin.style.top = `${(ry * 100).toFixed(1)}%`;
        const newLat = lat + (0.5 - ry) * 0.04;
        const newLng = lng + (rx - 0.5) * 0.05;
        updateGpsPin(newLat, newLng, true);
      });
    }
  }

  function initPropLeafletMap(lat, lng) {
    const container = document.getElementById('propGpsMapCanvas');
    if (!container) return;

    if (typeof L === 'undefined') {
      renderOfflineFallbackGpsMap(lat, lng);
      return;
    }

    if (!propGpsMapInstance) {
      propGpsMapInstance = L.map('propGpsMapCanvas').setView([lat, lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(propGpsMapInstance);

      propGpsMarker = L.marker([lat, lng], { draggable: true }).addTo(propGpsMapInstance);

      propGpsMarker.on('dragend', () => {
        const pos = propGpsMarker.getLatLng();
        updateGpsPin(pos.lat, pos.lng, true);
      });

      propGpsMapInstance.on('click', (e) => {
        updateGpsPin(e.latlng.lat, e.latlng.lng, true);
      });
    } else {
      propGpsMapInstance.setView([lat, lng], 14);
      if (propGpsMarker) propGpsMarker.setLatLng([lat, lng]);
    }

    setTimeout(() => {
      if (propGpsMapInstance) propGpsMapInstance.invalidateSize();
    }, 120);
  }

  async function reverseGeocodeMorocco(lat, lng) {
    const statusEl = document.getElementById('gpsMapStatusText');
    if (statusEl) statusEl.textContent = "Détection de la ville, secteur et rue...";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=fr`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const addr = data.address || {};

      const detectedCity = addr.city || addr.town || addr.village || addr.county || addr.state;
      const detectedDistrict = addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || addr.residential || addr.hamlet;
      const roadParts = [addr.road || addr.pedestrian || addr.footway || '', addr.house_number ? `N° ${addr.house_number}` : ''].filter(Boolean);
      const detectedStreet = roadParts.join(', ');

      if (detectedCity) document.getElementById('gpsMapCityInput').value = detectedCity;
      if (detectedDistrict) document.getElementById('gpsMapDistrictInput').value = detectedDistrict;
      if (detectedStreet) document.getElementById('gpsMapStreetInput').value = detectedStreet;

      if (statusEl) {
        statusEl.textContent = detectedStreet || detectedDistrict
          ? "Localisation détectée avec précision — vérifiez ou ajustez ci-dessous."
          : "Coordonnées GPS mises à jour — précisez le secteur ou la rue si besoin.";
      }
    } catch (_) {
      if (statusEl) {
        statusEl.textContent = "Position GPS enregistrée — ajustez le secteur ou la rue ci-dessous si besoin.";
      }
    }
  }

  function updateGpsPin(lat, lng, shouldReverse = false) {
    currentGpsCoords = { lat, lng };
    const coordsEl = document.getElementById('gpsMapCoordsDisplay');
    if (coordsEl) coordsEl.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    if (propGpsMarker) propGpsMarker.setLatLng([lat, lng]);
    if (propGpsMapInstance) propGpsMapInstance.panTo([lat, lng]);
    if (shouldReverse) reverseGeocodeMorocco(lat, lng);
  }

  window.openPropGpsMapModal = function() {
    const cityVal = document.getElementById('newPropCity')?.value || 'Marrakech';
    const districtVal = document.getElementById('newPropDistrict')?.value?.trim();
    const streetVal = document.getElementById('newPropStreet')?.value?.trim();
    const savedLat = parseFloat(document.getElementById('newPropLat')?.value);
    const savedLng = parseFloat(document.getElementById('newPropLng')?.value);

    const hub = MOROCCO_GPS_HUBS[cityVal] || MOROCCO_GPS_HUBS.Marrakech;
    const initLat = !isNaN(savedLat) ? savedLat : hub.lat;
    const initLng = !isNaN(savedLng) ? savedLng : hub.lng;

    currentGpsCoords = { lat: initLat, lng: initLng };
    document.getElementById('gpsMapCityInput').value = cityVal;
    document.getElementById('gpsMapDistrictInput').value = districtVal || hub.district;
    document.getElementById('gpsMapStreetInput').value = streetVal || hub.street;
    document.getElementById('gpsMapCoordsDisplay').textContent = `${initLat.toFixed(4)}, ${initLng.toFixed(4)}`;

    const modal = document.getElementById('modalPropGpsMap');
    if (modal) modal.style.display = 'flex';
    setTimeout(() => initPropLeafletMap(initLat, initLng), 60);
  };

  window.closePropGpsMapModal = function() {
    const modal = document.getElementById('modalPropGpsMap');
    if (modal) modal.style.display = 'none';
  };

  window.jumpToGpsPreset = function(city, district, street, lat, lng) {
    document.getElementById('gpsMapCityInput').value = city;
    document.getElementById('gpsMapDistrictInput').value = district;
    document.getElementById('gpsMapStreetInput').value = street;
    updateGpsPin(lat, lng, false);
    if (propGpsMapInstance) propGpsMapInstance.setView([lat, lng], 15);
    const statusEl = document.getElementById('gpsMapStatusText');
    if (statusEl) statusEl.textContent = `Secteur sélectionné : ${district}, ${city} (${street}).`;
  };

  window.searchGpsMapLocation = async function() {
    const q = document.getElementById('gpsMapSearchInput')?.value?.trim();
    const statusEl = document.getElementById('gpsMapStatusText');
    if (!q) return;

    const lowerQ = q.toLowerCase();
    const matchedKey = Object.keys(MOROCCO_GPS_HUBS).find(k => lowerQ.includes(k.toLowerCase()));

    if (statusEl) statusEl.textContent = `Recherche de "${q}" au Maroc...`;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=ma&limit=1&accept-language=fr&addressdetails=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0) {
        const hit = list[0];
        const lat = parseFloat(hit.lat);
        const lng = parseFloat(hit.lon);
        const addr = hit.address || {};
        document.getElementById('gpsMapCityInput').value = addr.city || addr.town || addr.village || (matchedKey || 'Marrakech');
        document.getElementById('gpsMapDistrictInput').value = addr.suburb || addr.neighbourhood || addr.quarter || q;
        document.getElementById('gpsMapStreetInput').value = addr.road || addr.pedestrian || '';
        updateGpsPin(lat, lng, false);
        if (propGpsMapInstance) propGpsMapInstance.setView([lat, lng], 15);
        if (statusEl) statusEl.textContent = `Emplacement trouvé : ${hit.display_name.split(',').slice(0, 3).join(', ')}`;
        return;
      }
    } catch (_) {
      // Fallback sur le hub marocain le plus proche
    }

    if (matchedKey) {
      const hub = MOROCCO_GPS_HUBS[matchedKey];
      jumpToGpsPreset(matchedKey, hub.district, hub.street, hub.lat, hub.lng);
    } else if (statusEl) {
      statusEl.textContent = "Aucun résultat exact trouvé — cliquez directement sur la carte ou saisissez le secteur.";
    }
  };

  window.locateUserOnGpsMap = function() {
    const statusEl = document.getElementById('gpsMapStatusText');
    if (!navigator.geolocation) {
      if (statusEl) statusEl.textContent = "Géolocalisation navigateur non supportée sur cet appareil.";
      return;
    }
    if (statusEl) statusEl.textContent = "Acquisition de votre signal GPS actuel...";
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateGpsPin(pos.coords.latitude, pos.coords.longitude, true);
        if (propGpsMapInstance) propGpsMapInstance.setView([pos.coords.latitude, pos.coords.longitude], 16);
      },
      () => {
        if (statusEl) statusEl.textContent = "Accès GPS refusé — sélectionnez un secteur ou cliquez sur la carte.";
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  window.confirmPropGpsLocation = function() {
    const cityVal = document.getElementById('gpsMapCityInput')?.value?.trim() || 'Marrakech';
    const districtVal = document.getElementById('gpsMapDistrictInput')?.value?.trim() || '';
    const streetVal = document.getElementById('gpsMapStreetInput')?.value?.trim() || '';

    const citySelect = document.getElementById('newPropCity');
    if (citySelect) {
      const options = Array.from(citySelect.options);
      const match = options.find(o => o.value.toLowerCase() === cityVal.toLowerCase() || cityVal.toLowerCase().includes(o.value.toLowerCase()));
      if (match) {
        citySelect.value = match.value;
      } else {
        const opt = document.createElement('option');
        opt.value = cityVal;
        opt.textContent = cityVal;
        citySelect.appendChild(opt);
        citySelect.value = cityVal;
      }
      citySelect.dispatchEvent(new Event('syncCustom'));
    }

    const districtInput = document.getElementById('newPropDistrict');
    const streetInput = document.getElementById('newPropStreet');
    if (districtInput) districtInput.value = districtVal;
    if (streetInput) streetInput.value = streetVal;

    document.getElementById('newPropLat').value = currentGpsCoords.lat.toFixed(5);
    document.getElementById('newPropLng').value = currentGpsCoords.lng.toFixed(5);

    const badge = document.getElementById('propGpsCoordsBadge');
    if (badge) {
      badge.textContent = `GPS ${currentGpsCoords.lat.toFixed(4)}, ${currentGpsCoords.lng.toFixed(4)}`;
      badge.style.display = 'inline-block';
    }

    closePropGpsMapModal();
  };

  window.handleHostAddPropertySubmit = function(e) {
    e.preventDefault();
    const title = document.getElementById('newPropTitle')?.value?.trim() || "Nouveau logement";
    const type = document.getElementById('newPropType')?.value || "Riad";
    const city = document.getElementById('newPropCity')?.value || "Marrakech";
    const district = document.getElementById('newPropDistrict')?.value?.trim() || "";
    const street = document.getElementById('newPropStreet')?.value?.trim() || "";
    const lat = document.getElementById('newPropLat')?.value;
    const lng = document.getElementById('newPropLng')?.value;
    const guests = document.getElementById('newPropGuests')?.value || "6";
    const desc = document.getElementById('newPropDesc')?.value?.trim() || "";
    const price = document.getElementById('newPropPrice')?.value || "1200";
    const photoMeta = getLocalPhotoSubmission('prop', "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80");

    const fullLocLabel = [city, district, street].filter(Boolean).join(' · ');

    submitListingForAdminApproval({
      id: 'mod-prop-' + Date.now(),
      vertical: 'lodging',
      status: 'pending',
      providerName: 'Karim El Mansouri (Hôte)',
      title,
      type,
      city,
      district,
      street,
      lat,
      lng,
      guests,
      description: desc,
      amenities: collectCheckedLabels('#formHostAddProperty'),
      price,
      photo: photoMeta.primaryUrl,
      photos: photoMeta.photos,
      photoCount: photoMeta.count,
      photoSummary: photoMeta.summary
    });

    closeHostAddPropertyModal();
    const gpsNote = (lat && lng) ? `\nCoordonnées GPS vérifiées : ${lat}, ${lng}` : '';
    showTikiAlert(
      `Demande transmise à l'Administrateur !\n\nVotre annonce "${title}" (${type} — ${fullLocLabel} - ${price} MAD / nuit | ${photoMeta.summary})${gpsNote} est en attente de validation dans Super-Administration → Modération des Annonces.\n\nElle sera publiée sur la plateforme publique dès approbation Admin.`,
      "En attente de validation Admin",
      "info"
    );
  };

  // Actions Mes Biens
  window.hostEditProperty = function(name) {
    showTikiPrompt(
      `Modifier le tarif par nuit (MAD) pour "${name}" :`,
      "1 350",
      (val) => {
        if (val) {
          showTikiAlert(`Le tarif de base de "${name}" a été mis à jour à ${val} MAD / nuit.`, "Tarif modifié", "success");
        }
      },
      "Modifier le logement"
    );
  };

  window.hostDeleteProperty = function(name, btn) {
    showTikiConfirm(
      `Êtes-vous sûr de vouloir retirer le bien "${name}" de votre catalogue Tiki ?\nToutes les réservations confirmées devront impérativement être honorées.`,
      () => {
        btn.closest('tr')?.remove();
        showTikiAlert(`Le bien "${name}" a été retiré de la publication.`, "Logement supprimé", "warning");
      },
      null,
      "Suppression du bien",
      "danger"
    );
  };

  // Filtres Mes biens & Réservations
  document.getElementById('hostSearchProperties')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#tableHostProperties tbody tr').forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });

  document.getElementById('hostStatusFilterProperties')?.addEventListener('change', (e) => {
    const s = e.target.value;
    document.querySelectorAll('#tableHostProperties tbody tr').forEach(tr => {
      tr.style.display = (s === 'all' || tr.dataset.status === s) ? '' : 'none';
    });
  });

  document.getElementById('hostSearchBookings')?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#tableHostBookings tbody tr').forEach(tr => {
      tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });

  document.getElementById('hostStatusFilterBookings')?.addEventListener('change', (e) => {
    const s = e.target.value;
    document.querySelectorAll('#tableHostBookings tbody tr').forEach(tr => {
      tr.style.display = (s === 'all' || tr.dataset.status === s) ? '' : 'none';
    });
  });

  document.getElementById('btnHostExportProperties')?.addEventListener('click', () => {
    showTikiToast("Export CSV de vos annonces généré avec succès", "success");
  });

  document.getElementById('btnHostExportBookings')?.addEventListener('click', () => {
    showTikiToast("Export CSV des réservations généré", "success");
  });

  // --- REVENUS & FINANCES ---
  window.downloadFinancialStatement = function() {
    showTikiAlert("Génération de votre relevé financier annuel (PDF conforme DGI Maroc)...\nLe téléchargement débutera dans un instant.", "Relevé fiscal", "info");
  };

  window.downloadMonthlyInvoice = function(month) {
    showTikiToast(`Facture de commission Tiki pour ${month} téléchargée (PDF)`, "success");
  };

  window.editHostBankDetails = function() {
    switchHostTab('host-pane-settings');
    showTikiToast("Vous pouvez mettre à jour votre RIB dans vos Paramètres", "info");
  };

  // --- INTERVENTIONS & MÉNAGE ---
  window.hostStartIntervention = function(btn) {
    const row = btn.closest('tr');
    const pill = row?.querySelector('.badge-status-pill');
    if (pill) {
      pill.className = 'badge-status-pill blue';
      pill.textContent = 'En cours';
    }
    btn.remove();
    showTikiToast("Intervention passée en cours d'exécution", "info");
  };

  window.hostFinishIntervention = function(btn) {
    const row = btn.closest('tr');
    const pill = row?.querySelector('.badge-status-pill');
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Terminé';
    }
    btn.parentElement.innerHTML = `<span style="font-size:0.8rem; color:#22c55e; font-weight:700;">Terminé</span>`;
    showTikiAlert("Intervention clôturée avec succès !", "Intervention terminée", "success");
  };

  window.openPlanInterventionModal = function() {
    showTikiPrompt(
      "Description du service à planifier (Ex: Ménage fin de séjour - Riad Anour) :",
      "Ménage complet après départ voyageur",
      (val) => {
        if (val) {
          const tbody = document.querySelector('#tableHostInterventions tbody');
          if (tbody) {
            const tr = document.createElement('tr');
            tr.dataset.status = 'afaire';
            tr.innerHTML = `
              <td class="font-bold">${val}</td>
              <td>Riad Anour Médina</td>
              <td>Aujourd'hui · 14h00</td>
              <td>Conciergerie Tiki</td>
              <td><span class="badge-status-pill orange">À faire</span></td>
              <td style="text-align:right;">
                <button class="btn-table-cancel" onclick="hostStartIntervention(this)">Démarrer</button>
                <button class="btn-table-cancel" onclick="hostFinishIntervention(this)">Terminer</button>
              </td>
            `;
            tbody.prepend(tr);
          }
          showTikiAlert(`Intervention "${val}" planifiée et transmise aux équipes terrain.`, "Intervention créée", "success");
        }
      },
      "Planifier une intervention"
    );
  };

  // --- MESSAGERIE HÔTE ---
  window.handleHostSendMessage = function(e) {
    e.preventDefault();
    const input = document.getElementById('inputHostChatMsg');
    const msg = input ? input.value.trim() : '';
    if (!msg) return;

    const thread = document.getElementById('hostChatThread');
    if (thread) {
      const bubble = document.createElement('div');
      bubble.style = 'align-self:flex-end; background:#1451f1; color:#fff; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;';
      bubble.innerHTML = `${msg}<div style="font-size:0.7rem; color:#bfdbfe; margin-top:4px; text-align:right;">À l'instant</div>`;
      thread.appendChild(bubble);
      thread.scrollTop = thread.scrollHeight;
    }
    input.value = '';
    showTikiToast("Message transmis à la voyageuse", "success");
  };

  // --- PARAMÈTRES HÔTE ---
  window.handleSaveHostProfile = function(e) {
    e.preventDefault();
    const name = document.getElementById('hostSettingsName')?.value || 'Karim El Mansouri';
    showTikiAlert(`Vos informations de profil pour ${name} ont été mises à jour.`, "Profil enregistré", "success");
  };

  window.handleSaveHostRib = function(e) {
    e.preventDefault();
    const bank = document.getElementById('hostBankName')?.value || 'Attijariwafa Bank';
    const rib = document.getElementById('hostRibNumber')?.value || '';
    showTikiAlert(`Vos coordonnées bancaires (${bank} - RIB ${rib}) ont été enregistrées.\nVos prochains versements seront automatiquement transférés sur ce compte.`, "RIB vérifié", "success");
  };

  // Attachement des écouteurs onglets hôte
  document.querySelectorAll('[data-host-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchHostTab(btn.dataset.hostTab);
    });
  });

  document.getElementById('menuItemHostDashboard')?.addEventListener('click', () => {
    showView('view-host-dashboard');
    switchHostTab('host-pane-overview');
  });

  document.getElementById('navLinkHost')?.addEventListener('click', () => {
    showView('view-host-dashboard');
    switchHostTab('host-pane-overview');
  });

  // PAGE DEVENIR HÔTE : CALCULATEUR DE REVENUS & ACTIONS (MAQUETTE CONFORME)
  // ==========================================================================
  const rangeHostPrice = document.getElementById('rangeHostPrice');
  const rangeHostNights = document.getElementById('rangeHostNights');
  const valHostPrice = document.getElementById('valHostPrice');
  const valHostNights = document.getElementById('valHostNights');
  const valHostCalculatedNet = document.getElementById('valHostCalculatedNet');

  function updateHostEstimator() {
    if (!rangeHostPrice || !rangeHostNights) return;
    const price = parseInt(rangeHostPrice.value, 10) || 800;
    const nights = parseInt(rangeHostNights.value, 10) || 18;

    // Track gradient fill dynamique
    const pricePercent = ((price - 200) / (5000 - 200)) * 100;
    const nightsPercent = ((nights - 1) / (30 - 1)) * 100;
    rangeHostPrice.style.background = `linear-gradient(to right, #1451f1 ${pricePercent}%, #e2e8f0 ${pricePercent}%)`;
    rangeHostNights.style.background = `linear-gradient(to right, #1451f1 ${nightsPercent}%, #e2e8f0 ${nightsPercent}%)`;

    if (valHostPrice) valHostPrice.textContent = price;
    if (valHostNights) valHostNights.textContent = nights;

    // Calcul exact : 800 * 18 * 0.92 = 13 248 MAD
    const gross = price * nights;
    const net = Math.round(gross * 0.92);
    if (valHostCalculatedNet) {
      valHostCalculatedNet.textContent = net.toLocaleString('fr-FR').replace(/\s/g, ' ') + ' MAD';
    }
  }

  rangeHostPrice?.addEventListener('input', updateHostEstimator);
  rangeHostNights?.addEventListener('input', updateHostEstimator);

  document.getElementById('btnHeroHostCta')?.addEventListener('click', () => {
    if (state.isLoggedIn && state.userRole === 'host') {
      showView('view-host-dashboard');
      document.getElementById('modalHostAddProperty').style.display = 'flex';
    } else {
      showView('view-register');
      setRegisterRole('immo');
    }
  });

  document.getElementById('btnHeroHostLearn')?.addEventListener('click', () => {
    document.getElementById('hostStepsSection')?.scrollIntoView({ behavior: 'smooth' });
  });


  // ==========================================================================
  // PAGE CONTACT ET AIDE (EXACTEMENT LA MAQUETTE FOURNIE)
  // ==========================================================================
  
  // Custom Dropdown Sujet (Design sur mesure sans select natif)
  const customSelect = document.getElementById('customSelectSubject');
  const selectTrigger = document.getElementById('selectTriggerSubject');
  const selectValue = document.getElementById('selectValueSubject');
  const hiddenSubjectInput = document.getElementById('contactSubject');
  const selectMenu = document.getElementById('selectMenuSubject');

  if (customSelect && selectTrigger) {
    selectTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = customSelect.classList.toggle('open');
      selectTrigger.setAttribute('aria-expanded', isOpen);
    });

    selectTrigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const isOpen = customSelect.classList.toggle('open');
        selectTrigger.setAttribute('aria-expanded', isOpen);
      }
    });

    selectMenu?.querySelectorAll('.tiki-select-option').forEach(option => {
      option.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = option.dataset.value;
        if (selectValue) selectValue.textContent = val;
        if (hiddenSubjectInput) hiddenSubjectInput.value = val;

        selectMenu.querySelectorAll('.tiki-select-option').forEach(opt => {
          opt.classList.remove('selected');
          opt.setAttribute('aria-selected', 'false');
        });
        option.classList.add('selected');
        option.setAttribute('aria-selected', 'true');

        customSelect.classList.remove('open');
        selectTrigger.setAttribute('aria-expanded', 'false');
      });
    });

    document.addEventListener('click', (e) => {
      if (!customSelect.contains(e.target)) {
        customSelect.classList.remove('open');
        selectTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && customSelect.classList.contains('open')) {
        customSelect.classList.remove('open');
        selectTrigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.getElementById('formContactPage')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName')?.value || 'Client';
    const email = document.getElementById('contactEmail')?.value || '';
    const subject = document.getElementById('contactSubject')?.value || 'Question sur une réservation';

    showTikiAlert(
      `Merci ${name} !\nVotre message concernant "${subject}" a été transmis avec succès à notre équipe d'assistance.\nUne confirmation détaillée vous a été envoyée à "${email}".`,
      "Message envoyé",
      "success"
    );
    e.target.reset();
    if (selectValue) selectValue.textContent = 'Question sur une réservation';
    if (hiddenSubjectInput) hiddenSubjectInput.value = 'Question sur une réservation';
    selectMenu?.querySelectorAll('.tiki-select-option').forEach((opt, idx) => {
      opt.classList.toggle('selected', idx === 0);
      opt.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
    });
  });

  document.querySelectorAll('.contact-city-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.contact-city-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const city = card.dataset.city;
      showTikiToast(`Découvrir les annonces à ${city}`, "info");
      setTimeout(() => {
        state.selectedCity = city;
        const inputCity = document.getElementById('inputLodgingCity');
        if (inputCity) inputCity.value = city;
        showView('view-logements');
        renderLodgingsCatalog();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 450);
    });
  });


  // ==========================================================================
  // SYSTÈME UNIVERSEL DE DROPDOWNS CUSTOM TIKI MAROC (ZERO POPUP NAVIGATEUR)
  // ==========================================================================
  function convertSelectToCustom(selectEl) {
    if (!selectEl || selectEl.dataset.customized === 'true') return;
    if (selectEl.classList.contains('native-select')) return;
    selectEl.dataset.customized = 'true';

    // Cacher le select natif tout en conservant son accessibilité et ses listeners
    selectEl.style.display = 'none';

    const isBlock = selectEl.classList.contains('transfer-input') || 
                    selectEl.classList.contains('auth-input') ||
                    selectEl.classList.contains('dash-form-select') ||
                    selectEl.id === 'newPropType' ||
                    selectEl.id === 'newPropCity' ||
                    selectEl.closest('.modal-card') !== null;

    const wrapper = document.createElement('div');
    wrapper.className = 'tiki-custom-select' + (isBlock ? ' block-select' : '');

    const trigger = document.createElement('div');
    trigger.className = 'tiki-select-trigger';
    trigger.tabIndex = 0;
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const valueSpan = document.createElement('span');
    valueSpan.className = 'tiki-select-value';
    const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
    valueSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

    const arrowSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrowSvg.setAttribute('class', 'tiki-select-arrow');
    arrowSvg.setAttribute('width', '14');
    arrowSvg.setAttribute('height', '14');
    arrowSvg.setAttribute('viewBox', '0 0 24 24');
    arrowSvg.setAttribute('fill', 'none');
    arrowSvg.setAttribute('stroke', 'currentColor');
    arrowSvg.setAttribute('stroke-width', '2');
    arrowSvg.setAttribute('stroke-linecap', 'round');
    arrowSvg.setAttribute('stroke-linejoin', 'round');
    const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    polyline.setAttribute('points', '6 9 12 15 18 9');
    arrowSvg.appendChild(polyline);

    trigger.appendChild(valueSpan);
    trigger.appendChild(arrowSvg);

    const menu = document.createElement('div');
    menu.className = 'tiki-select-menu';
    menu.setAttribute('role', 'listbox');

    Array.from(selectEl.options).forEach((opt) => {
      const optionDiv = document.createElement('div');
      optionDiv.className = 'tiki-select-option' + (opt.selected ? ' selected' : '');
      optionDiv.dataset.value = opt.value;
      optionDiv.textContent = opt.textContent;

      optionDiv.addEventListener('click', (e) => {
        e.stopPropagation();
        valueSpan.textContent = opt.textContent;
        selectEl.value = opt.value;

        menu.querySelectorAll('.tiki-select-option').forEach(o => o.classList.remove('selected'));
        optionDiv.classList.add('selected');

        wrapper.classList.remove('open');
        wrapper.classList.remove('open-up');
        trigger.setAttribute('aria-expanded', 'false');

        // Déclencher l'événement change natif pour activer les filtres et calculs
        selectEl.dispatchEvent(new Event('change', { bubbles: true }));
      });

      menu.appendChild(optionDiv);
    });

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('.tiki-custom-select.open').forEach(s => {
        if (s !== wrapper) {
          s.classList.remove('open');
          s.classList.remove('open-up');
        }
      });
      const isOpen = wrapper.classList.toggle('open');
      if (isOpen) {
        const rect = wrapper.getBoundingClientRect();
        const modalCard = wrapper.closest('.modal-card');
        const bottomLimit = modalCard ? Math.min(window.innerHeight, modalCard.getBoundingClientRect().bottom) : window.innerHeight;
        if (bottomLimit - rect.bottom < 220 && rect.top > 220) {
          wrapper.classList.add('open-up');
        } else {
          wrapper.classList.remove('open-up');
        }
      } else {
        wrapper.classList.remove('open-up');
      }
      trigger.setAttribute('aria-expanded', isOpen);
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger.click();
      }
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);
    selectEl.parentNode.insertBefore(wrapper, selectEl.nextSibling);

    selectEl.addEventListener('syncCustom', () => {
      const current = selectEl.options[selectEl.selectedIndex];
      if (current) {
        valueSpan.textContent = current.textContent;
        menu.querySelectorAll('.tiki-select-option').forEach(o => {
          o.classList.toggle('selected', o.dataset.value === current.value);
        });
      }
    });
  }

  function initAllCustomSelects() {
    document.querySelectorAll('select').forEach(convertSelectToCustom);
  }

  // Fermeture globale des dropdowns
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.tiki-custom-select.open').forEach(s => {
      if (!s.contains(e.target)) s.classList.remove('open');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.tiki-custom-select.open').forEach(s => {
        s.classList.remove('open');
      });
    }
  });


  /* ==========================================================================
     ESPACE LOUEUR AUTOMOBILE (ATLAS RENT CAR SARL - TIKI MAROC)
     ========================================================================== */
  const carRentalState = {
    currentCalMonth: 10, // 0-indexed: 10 = Nov 2026
    currentCalYear: 2026,
    selectedVehicleId: 'all',
    vehicles: [
      { id: 'v1', name: 'Dacia Duster 4x4 Prestige', immat: '11245-A-26', category: 'SUV / 4x4', fuel: 'Diesel', gearbox: 'Manuelle', km: 28450, hub: 'Marrakech RAK', price: 450, caution: 10000, status: 'Actif', img: 'assets/cars/car-duster.jpg' },
      { id: 'v2', name: 'Mercedes-Benz Classe S', immat: '88902-B-6', category: 'Berline Luxe', fuel: 'Essence', gearbox: 'Automatique', km: 14200, hub: 'Casablanca CMN', price: 2200, caution: 30000, status: 'Actif', img: 'assets/cars/car-mercedes.jpg' },
      { id: 'v3', name: 'Toyota Land Cruiser 300', immat: '45678-A-26', category: 'Grand SUV 7 places', fuel: 'Diesel', gearbox: 'Automatique', km: 31050, hub: 'Marrakech RAK', price: 1800, caution: 25000, status: 'Actif', img: 'assets/cars/car-toyota.jpg' },
      { id: 'v4', name: 'Renault Clio 5 Intens', immat: '73412-A-26', category: 'Citadine compacte', fuel: 'Essence', gearbox: 'Manuelle', km: 19800, hub: 'Marrakech RAK', price: 320, caution: 6000, status: 'En location', img: 'assets/cars/car-clio.jpg' },
      { id: 'v5', name: 'Range Rover Sport HSE', immat: '39102-B-6', category: 'SUV Premium', fuel: 'Hybride', gearbox: 'Automatique', km: 22100, hub: 'Casablanca CMN', price: 2500, caution: 35000, status: 'En révision', img: 'assets/cars/car-rangerover.jpg' }
    ],
    bookings: [
      { id: 'BK-CAR-801', client: 'Yassine El Amrani', phone: '+212 6 61 23 45 67', vehicle: 'Dacia Duster 4x4', immat: '11245-A-26', start: '14 nov. 26', end: '18 nov. 26', days: 4, amount: '1 800 MAD', caution: '10 000 MAD', hub: 'Aéroport Marrakech RAK', status: 'En attente' },
      { id: 'BK-CAR-799', client: 'Marc Lefevre', phone: '+33 6 12 34 56 78', vehicle: 'Toyota Land Cruiser', immat: '45678-A-26', start: '12 nov. 26', end: '19 nov. 26', days: 7, amount: '12 600 MAD', caution: '25 000 MAD', hub: 'Aéroport Marrakech RAK', status: 'Confirmé' },
      { id: 'BK-CAR-795', client: 'Sarah Benjelloun', phone: '+212 6 70 89 12 34', vehicle: 'Renault Clio 5', immat: '73412-A-26', start: '10 nov. 26', end: '15 nov. 26', days: 5, amount: '1 600 MAD', caution: '6 000 MAD', hub: 'Aéroport Casablanca CMN', status: 'En cours' },
      { id: 'BK-CAR-788', client: 'David Cohen', phone: '+33 7 45 89 01 23', vehicle: 'Mercedes Classe S', immat: '88902-B-6', start: '01 nov. 26', end: '06 nov. 26', days: 5, amount: '11 000 MAD', caution: '30 000 MAD', hub: 'Aéroport Casablanca CMN', status: 'Terminé' }
    ],
    handovers: [
      { id: 'HO-101', type: 'Départ', ref: 'BK-CAR-801', vehicle: 'Dacia Duster 4x4 (11245-A-26)', client: 'Yassine El Amrani', place: 'Aéroport RAK Terminal 1', time: '14h30', km: '28 450 km', fuel: '4/4 (Plein)', agent: 'Karim E.', status: 'À faire' },
      { id: 'HO-102', type: 'Retour', ref: 'BK-CAR-795', vehicle: 'Renault Clio 5 (73412-A-26)', client: 'Sarah Benjelloun', place: 'Aéroport RAK Terminal 2', time: '17h00', km: '20 150 km', fuel: '4/4 (Plein)', agent: 'Khadija M.', status: 'À réceptionner' },
      { id: 'HO-098', type: 'Départ', ref: 'BK-CAR-799', vehicle: 'Toyota Land Cruiser (45678-A-26)', client: 'Marc Lefevre', place: 'Aéroport RAK Hub VIP', time: '10h15', km: '31 050 km', fuel: '4/4 (Plein)', agent: 'Karim E.', status: 'Clés remises' },
      { id: 'HO-094', type: 'Retour', ref: 'BK-CAR-788', vehicle: 'Mercedes Classe S (88902-B-6)', client: 'David Cohen', place: 'Aéroport CMN Terminal 1', time: '12h00', km: '14 820 km', fuel: '4/4 (Plein)', agent: 'Omar T.', status: 'Clôturé' }
    ]
  };

  function switchCarTab(tabId) {
    document.querySelectorAll('#view-car-dashboard [data-car-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.carTab === tabId);
    });
    document.querySelectorAll('#view-car-dashboard .dash-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });

    const carTitle = document.getElementById('carGreetingTitle');
    if (carTitle) {
      const carTitles = {
        'car-pane-overview': 'Bonjour, Atlas Rent Car',
        'car-pane-vehicles': 'Gestion de Flotte & Véhicules',
        'car-pane-availability': 'Calendrier & Disponibilités Flotte',
        'car-pane-pricing': 'Tarifs, Cautions & Franchises',
        'car-pane-conditions': 'Conditions de Location & Contrats',
        'car-pane-bookings': 'Réservations & Contrats de Location',
        'car-pane-documents': 'Documents Réglementaires & Cartes Grises',
        'car-pane-handovers': 'Remises de Clés & États des Lieux',
        'car-pane-crm': 'Mini CRM Conducteurs & PV Radars NARSA'
      };
      if (carTitles[tabId]) carTitle.textContent = carTitles[tabId];
    }

    if (tabId === 'car-pane-availability') {
      renderCarCalendarGrid();
    }
    if (tabId === 'car-pane-vehicles') {
      filterCarVehicles();
    }
    if (tabId === 'car-pane-bookings') {
      filterCarBookings();
    }
  }
  window.switchCarTab = switchCarTab;

  function goToCarAvailability() { switchCarTab('car-pane-availability'); }
  window.goToCarAvailability = goToCarAvailability;

  function goToCarPricing() { switchCarTab('car-pane-pricing'); }
  window.goToCarPricing = goToCarPricing;

  // --- CALENDRIER DISPONIBILITÉS LOUER AUTO ---
  const carMonthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  function renderCarCalendarGrid() {
    const grid = document.getElementById('carCalGridDays');
    if (!grid) return;

    const month = carRentalState.currentCalMonth;
    const year = carRentalState.currentCalYear;
    const titleEl = document.getElementById('carCalMonthTitle');
    if (titleEl) {
      titleEl.textContent = `${carMonthNames[month]} ${year}`;
    }

    const selectEl = document.getElementById('carAvailSelect');
    const selectedVeh = selectEl ? selectEl.value : 'all';

    let html = '';
    const daysInMonth = 30; // standard mock for nov 2026

    for (let day = 1; day <= daysInMonth; day++) {
      let status = 'open';
      let title = 'Libre';
      let badge = '4/5 disp.';
      let price = '450 MAD';

      if (selectedVeh === 'all') {
        if (day >= 1 && day <= 6) {
          badge = '3/5 disp.';
          title = 'Mercedes louée';
        } else if (day >= 10 && day <= 15) {
          badge = '2/5 disp.';
          title = 'Clio & Toyota louées';
        } else if (day >= 14 && day <= 18) {
          badge = '1/5 disp.';
          title = 'Duster, Clio, Toyota';
        } else if (day >= 22 && day <= 25) {
          badge = '3/5 disp.';
          title = 'Range Rover en révision';
        } else {
          badge = '5/5 disp.';
          title = 'Flotte libre';
        }
      } else if (selectedVeh === 'duster') {
        price = '450 MAD';
        if (day >= 14 && day <= 18) {
          status = 'booked';
          title = 'Yassine (RAK)';
        }
      } else if (selectedVeh === 'mercedes') {
        price = '2 200 MAD';
        if (day >= 1 && day <= 6) {
          status = 'booked';
          title = 'David Cohen (CMN)';
        }
      } else if (selectedVeh === 'toyota') {
        price = '1 800 MAD';
        if (day >= 12 && day <= 19) {
          status = 'booked';
          title = 'Marc Lefevre (RAK)';
        }
      } else if (selectedVeh === 'clio') {
        price = '320 MAD';
        if (day >= 10 && day <= 15) {
          status = 'booked';
          title = 'Sarah B. (RAK)';
        }
      } else if (selectedVeh === 'rangerover') {
        price = '2 500 MAD';
        if (day >= 22 && day <= 25) {
          status = 'blocked';
          title = 'Révision AXA';
        }
      }

      html += `
        <div class="host-cal-day ${status}" data-day="${day}" style="padding:10px 8px; border-radius:8px; border:1px solid #e2e8f0; background:#fff; min-height:68px; display:flex; flex-direction:column; justify-content:space-between; cursor:pointer;" onclick="handleCarCalDayClick(${day})">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.88rem; font-weight:700; color:#0f172a;">${day}</span>
            <span style="font-size:0.7rem; font-weight:700; color:${status === 'booked' ? '#1451f1' : (status === 'blocked' ? '#d97706' : '#059669')};">${status === 'booked' ? 'Loué' : (status === 'blocked' ? 'Immobilisé' : 'Libre')}</span>
          </div>
          <div style="font-size:0.75rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${title}
          </div>
          <div style="font-size:0.72rem; font-weight:700; color:#0284c7;">
            ${badge}
          </div>
        </div>
      `;
    }

    grid.innerHTML = html;

    const statsEl = document.getElementById('carCalStatsText');
    if (statsEl) {
      statsEl.textContent = "84% d'utilisation de la flotte ce mois-ci · 23 jours loués · 2 entretiens planifiés";
    }
  }
  window.renderCarCalendarGrid = renderCarCalendarGrid;

  function carCalPrevMonth() {
    if (carRentalState.currentCalMonth > 0) {
      carRentalState.currentCalMonth--;
    } else {
      carRentalState.currentCalMonth = 11;
      carRentalState.currentCalYear--;
    }
    renderCarCalendarGrid();
  }
  window.carCalPrevMonth = carCalPrevMonth;

  function carCalNextMonth() {
    if (carRentalState.currentCalMonth < 11) {
      carRentalState.currentCalMonth++;
    } else {
      carRentalState.currentCalMonth = 0;
      carRentalState.currentCalYear++;
    }
    renderCarCalendarGrid();
  }
  window.carCalNextMonth = carCalNextMonth;

  function handleCarCalDayClick(day) {
    alert(`Jour sélectionné : ${day} ${carMonthNames[carRentalState.currentCalMonth]} ${carRentalState.currentCalYear}\nVéhicule : ${document.getElementById('carAvailSelect')?.value || 'Tous'}\n\nCe créneau est modifiable depuis l'outil d'immobilisation pour révision ci-dessous.`);
  }
  window.handleCarCalDayClick = handleCarCalDayClick;

  function executeCarMaintenanceBlock() {
    const start = document.getElementById('carMaintStart')?.value || '2026-11-22';
    const end = document.getElementById('carMaintEnd')?.value || '2026-11-25';
    const reason = document.getElementById('carMaintReason')?.value || 'Révision périodique & Contrôle technique';
    const veh = document.getElementById('carAvailSelect')?.options[document.getElementById('carAvailSelect')?.selectedIndex]?.text || 'Véhicule';

    alert(`Immobilisation enregistrée avec succès !\nVéhicule : ${veh}\nPériode : du ${start} au ${end}\nMotif : ${reason}\n\nLe véhicule a été bloqué sur le calendrier et n'apparaîtra pas dans les recherches clients.`);
    renderCarCalendarGrid();
  }
  window.executeCarMaintenanceBlock = executeCarMaintenanceBlock;

  function blockCarMaintenancePrompt() {
    switchCarTab('car-pane-availability');
    const startInput = document.getElementById('carMaintStart');
    if (startInput) {
      startInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      startInput.focus();
    }
  }
  window.blockCarMaintenancePrompt = blockCarMaintenancePrompt;

  // --- FILTRES ET GESTION VÉHICULES ---
  function filterCarVehicles() {
    const q = (document.getElementById('carSearchVehicles')?.value || '').toLowerCase().trim();
    const cat = document.getElementById('carFilterCategory')?.value || '';
    const stat = document.getElementById('carFilterStatus')?.value || '';

    const tbody = document.querySelector('#tableCarVehicles tbody');
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr');
    rows.forEach(r => {
      const text = r.textContent.toLowerCase();
      let match = true;
      if (q && !text.includes(q)) match = false;
      if (cat && !text.includes(cat.toLowerCase())) match = false;
      if (stat && !text.includes(stat.toLowerCase())) match = false;
      r.style.display = match ? '' : 'none';
    });
  }
  window.filterCarVehicles = filterCarVehicles;

  document.getElementById('carSearchVehicles')?.addEventListener('input', filterCarVehicles);
  document.getElementById('carFilterCategory')?.addEventListener('change', filterCarVehicles);
  document.getElementById('carFilterStatus')?.addEventListener('change', filterCarVehicles);

  function openCarAddVehicleModal() {
    const modal = document.getElementById('modalCarAddVehicle');
    if (modal) {
      resetLocalPhotoUploader('car');
      modal.style.display = 'flex';
      if (typeof initAllCustomSelects === 'function') initAllCustomSelects();
    }
  }
  window.openCarAddVehicleModal = openCarAddVehicleModal;

  function closeCarAddVehicleModal() {
    const modal = document.getElementById('modalCarAddVehicle');
    if (modal) modal.style.display = 'none';
  }
  window.closeCarAddVehicleModal = closeCarAddVehicleModal;

  function handleCarAddVehicleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const title = document.getElementById('newCarTitle')?.value?.trim() || 'Nouveau Véhicule';
    const plate = document.getElementById('newCarPlate')?.value?.trim() || '00000-A-26';
    const cat = document.getElementById('newCarCategory')?.value || 'SUV & 4x4';
    const trans = document.getElementById('newCarTransmission')?.value || 'Automatique';
    const fuel = document.getElementById('newCarFuel')?.value || 'Diesel';
    const airportDelivery = document.getElementById('newCarAirportDelivery')?.value || 'free';
    const airportHub = document.getElementById('newCarAirportHub')?.value || 'Marrakech RAK';
    const price = document.getElementById('newCarPrice')?.value || '650';
    const caution = document.getElementById('newCarDeposit')?.value || '10000';
    const photoMeta = getLocalPhotoSubmission('car', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80');

    const hubShort = airportHub === 'Tous les hubs' ? 'Tous Aéroports' : (airportHub.split(' ')[1] || airportHub);
    const airportConfig = {
      free: { desc: 'Livraison Gratuite (Inclus)', color: '#0284c7', label: `Livraison Aéroport ${hubShort} (Inclus)` },
      paid: { desc: 'Livraison avec supplément (+150 MAD)', color: '#d97706', label: `Livraison Aéroport ${hubShort} (+150 MAD)` }
    };
    const cfg = airportConfig[airportDelivery];
    const airportDeliveryDesc = cfg ? cfg.desc : 'Retrait agence uniquement';
    const airportBadgeHtml = cfg
      ? `<div style="display:inline-flex; align-items:center; gap:4px; margin-top:2px; font-size:0.75rem; color:${cfg.color}; font-weight:700;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.3c.4-.2.6-.6.5-1.1z"></path></svg>
          ${cfg.label}
        </div>`
      : `<div style="font-size:0.75rem; color:#64748b; margin-top:2px;">Retrait en agence uniquement</div>`;

    submitListingForAdminApproval({
      id: 'mod-car-' + Date.now(),
      vertical: 'car',
      status: 'pending',
      providerName: 'Atlas Rent Car (Loueur)',
      title,
      plate,
      category: cat,
      transmission: trans,
      fuel,
      airportDelivery,
      airportHub,
      airportBadgeHtml,
      amenities: collectCheckedLabels('#formCarAddVehicle'),
      price,
      caution,
      photo: photoMeta.primaryUrl,
      photos: photoMeta.photos,
      photoSummary: photoMeta.summary
    });

    const kpi = document.getElementById('carKpiFleet');
    if (kpi) {
      const current = parseInt(kpi.textContent, 10) || 5;
      kpi.textContent = (current + 1) + " véhicules";
    }

    closeCarAddVehicleModal();
    showTikiAlert(
      `Demande transmise à l'Administrateur !\n\n- Véhicule : ${title} (${plate})\n- Catégorie : ${cat} | ${trans} · ${fuel}\n- Option Aéroport : ${airportHub} (${airportDeliveryDesc})\n- Médias : ${photoMeta.summary}\n- Tarif : ${price} MAD / jour | Caution CMI : ${caution} MAD\n\nCe véhicule est en attente de validation dans Super-Administration → Modération des Annonces avant sa publication sur Tiki.ma.`,
      "En attente de validation Admin",
      "info"
    );
  }
  window.handleCarAddVehicleSubmit = handleCarAddVehicleSubmit;

  function carEditVehicle(idOrPlate) {
    const newPrice = prompt(`Modifier le tarif journalier (MAD) pour le véhicule ${idOrPlate} :`, "500");
    if (newPrice !== null && newPrice.trim() !== "") {
      alert(`Tarif mis à jour : ${newPrice} MAD / jour.\nLa nouvelle tarification est synchronisée avec la passerelle CMI.`);
    }
  }
  window.carEditVehicle = carEditVehicle;

  function carDeleteVehicle(nameOrBtn, maybeBtn) {
    const btn = (maybeBtn && typeof maybeBtn.closest === 'function') ? maybeBtn : nameOrBtn;
    if (confirm("Êtes-vous sûr de vouloir retirer ce véhicule de la flotte active Atlas Rent Car ?")) {
      const tr = btn && typeof btn.closest === 'function' ? btn.closest('tr') : null;
      if (tr) tr.remove();
      const kpi = document.getElementById('carKpiFleet');
      if (kpi) {
        const current = parseInt(kpi.textContent) || 5;
        kpi.textContent = Math.max(0, current - 1) + " véhicules";
      }
      alert("Véhicule retiré de votre flotte avec succès.");
    }
  }
  window.carDeleteVehicle = carDeleteVehicle;

  function exportCarFleetCSV() {
    const csvContent = "data:text/csv;charset=utf-8," +
      "Immatriculation,Modele,Categorie,Transmission,Carburant,Tarif_MAD,Caution_MAD,Statut\n" +
      "11245-A-26,Dacia Duster 4x4,SUV,Manuelle,Diesel,450,10000,Actif\n" +
      "88902-B-6,Mercedes-Benz Classe S,Berline Luxe,Automatique,Essence,2200,30000,Actif\n" +
      "45678-A-26,Toyota Land Cruiser 300,Grand SUV,Automatique,Diesel,1800,25000,Actif\n" +
      "73412-A-26,Renault Clio 5,Citadine,Manuelle,Essence,320,6000,En location\n" +
      "39102-B-6,Range Rover Sport HSE,SUV Premium,Automatique,Hybride,2500,35000,En revision\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "flotte_atlas_rent_car_2026.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert("Export CSV de votre flotte téléchargé avec succès !");
  }
  window.exportCarFleetCSV = exportCarFleetCSV;

  // --- TARIFS & CAUTION ---
  function updateCarPricingView() {
    const select = document.getElementById('carPricingSelect');
    const val = select ? select.value : 'duster';
    const priceInput = document.getElementById('carInputPrice');
    const depositInput = document.getElementById('carInputDeposit');

    if (val === 'duster') {
      if (priceInput) priceInput.value = '450';
      if (depositInput) depositInput.value = '10000';
    } else if (val === 'mercedes') {
      if (priceInput) priceInput.value = '2200';
      if (depositInput) depositInput.value = '30000';
    } else if (val === 'toyota') {
      if (priceInput) priceInput.value = '1800';
      if (depositInput) depositInput.value = '25000';
    } else if (val === 'clio') {
      if (priceInput) priceInput.value = '320';
      if (depositInput) depositInput.value = '6000';
    } else if (val === 'rangerover') {
      if (priceInput) priceInput.value = '2500';
      if (depositInput) depositInput.value = '35000';
    }
  }
  window.updateCarPricingView = updateCarPricingView;

  function saveCarPricingSettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    const select = document.getElementById('carPricingSelect');
    const vehName = select ? select.options[select.selectedIndex].text : 'Véhicule';
    const price = document.getElementById('carInputPrice')?.value || '450';
    const dep = document.getElementById('carInputDeposit')?.value || '10000';

    alert(`Grille tarifaire et politique de caution enregistrées avec succès !\nVéhicule : ${vehName}\nTarif journalier : ${price} MAD / jour\nCaution pré-autorisation CMI : ${dep} MAD\nLes règles de majoration haute-saison (+25%) et de remise longue durée sont actives.`);
  }
  window.saveCarPricingSettings = saveCarPricingSettings;

  function saveCarConditionsSettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    alert("Conditions de location sauvegardées avec succès !\nÂge minimum conducteur : 21 ans (25 ans catégorie Luxe)\nPermis requis : 2 ans minimum\nPolitique carburant : Plein à plein\nRestitution caution Tiki Guard : Libération automatique sous 72h.");
  }
  window.saveCarConditionsSettings = saveCarConditionsSettings;

  // --- DOCUMENTS FLOTTE & CLIENTS ---
  function viewCarDocPDF(docName) {
    alert(`Ouverture sécurisée du document officiel CNDP :\n${docName}\n\nDocument certifié conforme, archivé sous protocole sécurisé Tiki Guard.`);
  }
  window.viewCarDocPDF = viewCarDocPDF;

  function downloadContractPDF(ref) {
    alert(`Téléchargement du contrat de location officiel Tiki Maroc & Atlas Rent Car SARL\nRéférence : ${ref}\n\nContrat signé électroniquement avec empreinte horodatée conforme au Dahir n° 1-07-129.`);
  }
  window.downloadContractPDF = downloadContractPDF;

  function uploadCarDocPrompt(docType) {
    alert(`Téléversement de document : ${docType}\n\nVeuillez sélectionner le fichier numérique (PDF, PNG ou JPG, max 10 Mo).\nLe fichier sera analysé et certifié conforme.`);
  }
  window.uploadCarDocPrompt = uploadCarDocPrompt;

  function openCarDocsFor(vehicleRef) {
    switchCarTab('car-pane-documents');
  }
  window.openCarDocsFor = openCarDocsFor;

  // --- REMISES DE CLÉS & ÉTATS DES LIEUX ---
  let currentHandoverRef = null;

  function openCarHandoverModal(ref) {
    currentHandoverRef = ref || 'BK-CAR-801';
    const modal = document.getElementById('modalCarHandover');
    if (!modal) return;

    const titleEl = document.getElementById('handoverTitleModal');
    const subEl = document.getElementById('handoverSubModal');
    const kmInput = document.getElementById('handoverKm');

    if (currentHandoverRef === 'BK-CAR-801' || currentHandoverRef === 'HO-101') {
      if (titleEl) titleEl.textContent = "Remise des clés (Départ) — Dacia Duster 4x4";
      if (subEl) subEl.textContent = "Locataire : Yassine El Amrani · RAK Terminal 1 · Réf BK-CAR-801";
      if (kmInput) kmInput.value = "28450";
    } else if (currentHandoverRef === 'BK-CAR-795' || currentHandoverRef === 'HO-102') {
      if (titleEl) titleEl.textContent = "Restitution du véhicule (Retour) — Renault Clio 5";
      if (subEl) subEl.textContent = "Locataire : Sarah Benjelloun · RAK Terminal 2 · Réf BK-CAR-795";
      if (kmInput) kmInput.value = "20150";
    } else {
      if (titleEl) titleEl.textContent = `État des lieux numérique — ${currentHandoverRef}`;
      if (subEl) subEl.textContent = "Contrôle de départ et remise des clés officielle";
    }

    modal.style.display = 'flex';
  }
  window.openCarHandoverModal = openCarHandoverModal;

  function closeCarHandoverModal() {
    const modal = document.getElementById('modalCarHandover');
    if (modal) modal.style.display = 'none';
  }
  window.closeCarHandoverModal = closeCarHandoverModal;

  function handleCarHandoverSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const km = document.getElementById('handoverKm')?.value || '28 450';
    const fuel = document.getElementById('handoverFuel')?.value || '4/4 (Plein)';
    const obs = document.getElementById('handoverBodyCheck')?.value || 'Véhicule propre, sans anomalie';

    // Mettre à jour la ligne du tableau
    const tbody = document.querySelector('#tableCarHandovers tbody');
    if (tbody) {
      const rows = tbody.querySelectorAll('tr');
      rows.forEach(r => {
        if (r.textContent.includes('Yassine El Amrani') || r.textContent.includes('HO-101')) {
          const cells = r.querySelectorAll('td');
          if (cells.length >= 7) {
            cells[5].innerHTML = '<span class="badge-status-pill green">Clés remises</span>';
            cells[6].innerHTML = '<button class="btn-dash-action" onclick="viewHandoverDetails(\'HO-101\')">Voir fiche</button>';
          }
        }
      });
    }

    const kpi = document.getElementById('carKpiHandovers');
    if (kpi) {
      kpi.textContent = "1 en cours";
    }

    closeCarHandoverModal();
    alert(`État des lieux numérique validé avec succès !\nCompteur : ${km} km | Carburant : ${fuel}\nObservations : ${obs}\n\nSignature numérique certifiée Tiki Guard enregistrée.\nLes clés ont été officiellement remises au locataire.`);
  }
  window.handleCarHandoverSubmit = handleCarHandoverSubmit;

  function viewHandoverDetails(id) {
    alert(`Fiche d'état des lieux numérique : ${id}\nStatut : Validé et contresigné\nCarrosserie : Conforme au rapport numérique\nCarburant : Plein (4/4)\nContrat archivé sous référence Tiki Guard.`);
  }
  window.viewHandoverDetails = viewHandoverDetails;

  // --- RÉSERVATIONS ---
  function filterCarBookings() {
    const q = (document.getElementById('carSearchBookings')?.value || '').toLowerCase().trim();
    const stat = document.getElementById('carFilterBookingStatus')?.value || '';

    const tbody = document.querySelector('#tableCarBookings tbody');
    if (!tbody) return;

    const rows = tbody.querySelectorAll('tr');
    rows.forEach(r => {
      const text = r.textContent.toLowerCase();
      let match = true;
      if (q && !text.includes(q)) match = false;
      if (stat && !text.includes(stat.toLowerCase())) match = false;
      r.style.display = match ? '' : 'none';
    });
  }
  window.filterCarBookings = filterCarBookings;

  document.getElementById('carSearchBookings')?.addEventListener('input', filterCarBookings);
  document.getElementById('carFilterBookingStatus')?.addEventListener('change', filterCarBookings);

  function carAcceptBooking(id) {
    if (confirm(`Confirmer la réservation ${id} et verrouiller l'empreinte bancaire de caution ?`)) {
      const tbody = document.querySelector('#tableCarBookings tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          if (r.textContent.includes(id)) {
            const cells = r.querySelectorAll('td');
            if (cells.length >= 7) {
              cells[5].innerHTML = '<span class="badge-status-pill green">Confirmé</span>';
              cells[6].innerHTML = `
                <div style="display:flex; gap:6px;">
                  <button class="btn-dash-action" onclick="openCarHandoverModal('${id}')">Remettre clés</button>
                  <button class="btn-dash-action" onclick="downloadContractPDF('${id}')">Contrat PDF</button>
                </div>
              `;
            }
          }
        });
      }
      alert(`Réservation ${id} confirmée avec succès !\nLe client a reçu sa confirmation par SMS et email avec les instructions pour le Terminal aéroport.\nLa caution a été sécurisée sur la carte CMI.`);
    }
  }
  window.carAcceptBooking = carAcceptBooking;

  function carRefuseBooking(id) {
    if (confirm(`Refuser la réservation ${id} ? L'empreinte de caution sera immédiatement débloquée sans frais pour le voyageur.`)) {
      const tbody = document.querySelector('#tableCarBookings tbody');
      if (tbody) {
        tbody.querySelectorAll('tr').forEach(r => {
          if (r.textContent.includes(id)) {
            const cells = r.querySelectorAll('td');
            if (cells.length >= 7) {
              cells[5].innerHTML = '<span class="badge-status-pill danger">Refusé</span>';
              cells[6].innerHTML = '<span style="font-size:0.8rem; color:#94a3b8;">Annulé</span>';
            }
          }
        });
      }
      alert(`Réservation ${id} refusée. L'empreinte bancaire a été libérée.`);
    }
  }
  window.carRefuseBooking = carRefuseBooking;

  function carReleaseDeposit(id) {
    if (confirm(`Libérer la caution CMI pour la réservation ${id} ?\nCette action est irréversible et restitue l'empreinte bancaire au client.`)) {
      alert(`Caution CMI libérée avec succès pour le contrat ${id} !\nL'ordre de mainlevée a été transmis à la passerelle bancaire.`);
    }
  }
  window.carReleaseDeposit = carReleaseDeposit;

  function openCarManualBookingModal() {
    const client = prompt("Nom et prénom du locataire direct :", "Karim Berrada");
    if (!client) return;
    const veh = prompt("Véhicule loué (ex: Dacia Duster 4x4) :", "Dacia Duster 4x4");
    const amount = prompt("Montant total de la location en MAD :", "2 400");
    alert(`Réservation directe enregistrée avec succès !\nLocataire : ${client}\nVéhicule : ${veh}\nMontant : ${amount} MAD\nLe contrat a été généré dans votre tableau de bord.`);
  }
  window.openCarManualBookingModal = openCarManualBookingModal;

  function exportCarBookingsCSV() {
    const csvContent = "data:text/csv;charset=utf-8," +
      "Ref,Client,Telephone,Vehicule,Immatriculation,Depart,Retour,Duree,Montant_MAD,Caution_MAD,Statut\n" +
      "BK-CAR-801,Yassine El Amrani,+212661234567,Dacia Duster 4x4,11245-A-26,14-11-2026,18-11-2026,4,1800,10000,En attente\n" +
      "BK-CAR-799,Marc Lefevre,+33612345678,Toyota Land Cruiser,45678-A-26,12-11-2026,19-11-2026,7,12600,25000,Confirme\n" +
      "BK-CAR-795,Sarah Benjelloun,+212670891234,Renault Clio 5,73412-A-26,10-11-2026,15-11-2026,5,1600,6000,En cours\n" +
      "BK-CAR-788,David Cohen,+33745890123,Mercedes Classe S,88902-B-6,01-11-2026,06-11-2026,5,11000,30000,Termine\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "reservations_atlas_rent_car.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert("Export CSV des réservations téléchargé avec succès !");
  }
  window.exportCarBookingsCSV = exportCarBookingsCSV;

  // --- MESSAGERIE & PARAMÈTRES ---
  function handleCarSendMessage(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById('inputCarChatMsg');
    const msg = (input ? input.value : '').trim();
    if (!msg) return;

    const thread = document.getElementById('carChatThread');
    if (thread) {
      const bubble = document.createElement('div');
      bubble.style.cssText = 'align-self:flex-end; background:#0284c7; color:#fff; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;';
      bubble.textContent = msg;
      thread.appendChild(bubble);
      thread.scrollTop = thread.scrollHeight;
    }
    if (input) input.value = '';
  }
  window.handleCarSendMessage = handleCarSendMessage;

  function openCarChatWith(name) {
    switchCarTab('car-pane-messages');
    alert(`Ouverture du fil de discussion sécurisé avec : ${name}`);
  }
  window.openCarChatWith = openCarChatWith;

  function handleSaveCarAgencySettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    alert("Coordonnées de l'agence Atlas Rent Car SARL enregistrées avec succès !\nRegistre du Commerce : 45892 Marrakech\nIdentifiant Fiscal : 38920114 | ICE : 002345891000034\nPoints de livraison aéroports : Marrakech RAK & Casablanca CMN.");
  }
  window.handleSaveCarAgencySettings = handleSaveCarAgencySettings;

  function handleSaveCarRibSettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    alert("Coordonnées bancaires RIB (Attijariwafa Bank Maroc) mises à jour avec succès !\nLes virements de vos revenus locatifs nets seront exécutés tous les lundis.");
  }
  window.handleSaveCarRibSettings = handleSaveCarRibSettings;

  // Navigation Links Espace Loueur Automobile
  document.getElementById('menuItemCarDashboard')?.addEventListener('click', () => showView('view-car-dashboard'));
  document.getElementById('menuItemCarDashboardLoggedOut')?.addEventListener('click', () => showView('view-car-dashboard'));
  document.getElementById('footerLinkCarDash')?.addEventListener('click', () => showView('view-car-dashboard'));
  document.getElementById('btnCarLogout')?.addEventListener('click', () => handleLogout());

  // Sidebar Loueur Auto Tabs
  document.querySelectorAll('#view-car-dashboard .dash-side-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.carTab;
      if (tab) switchCarTab(tab);
    });
  });



  /* ==========================================================================
     ESPACE PROFIL MIXTE (CLIENT + HÔTE IMMOBILIER + LOUEUR AUTOMOBILE)
     ========================================================================== */
  function switchMixedTab(tabId) {
    document.querySelectorAll('#view-mixed-dashboard [data-mixed-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mixedTab === tabId);
    });
    document.querySelectorAll('#view-mixed-dashboard .dash-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === tabId);
    });

    if (tabId === 'mixed-pane-calendar' && typeof renderMixedCalendarGrid === 'function') {
      renderMixedCalendarGrid();
    }
  }
  window.switchMixedTab = switchMixedTab;

  function renderMixedCalendarGrid() {
    const grid = document.getElementById('mixedCalGridDays');
    if (!grid) return;

    const filter = document.getElementById('mixedCalFilterSelect')?.value || 'all';
    let html = '';

    for (let day = 1; day <= 30; day++) {
      let events = [];

      // Immo events
      if (filter === 'all' || filter === 'immo') {
        if (day >= 7 && day <= 12) events.push({ label: 'Riad Anour (Sophie M.)', color: '#1451f1' });
        if (day >= 14 && day <= 20) events.push({ label: 'Villa Palm. (Ahmed B.)', color: '#1451f1' });
        if (day >= 26 && day <= 30) events.push({ label: 'Penthouse (Maria F.)', color: '#1451f1' });
      }

      // Auto events
      if (filter === 'all' || filter === 'auto') {
        if (day >= 1 && day <= 6) events.push({ label: 'Mercedes (David C.)', color: '#0284c7' });
        if (day >= 10 && day <= 15) events.push({ label: 'Clio 5 (Sarah B.)', color: '#0284c7' });
        if (day >= 12 && day <= 19) events.push({ label: 'Land Cruiser (Marc L.)', color: '#0284c7' });
        if (day >= 14 && day <= 18) events.push({ label: 'Duster (Yassine E.)', color: '#0284c7' });
      }

      // Perso / Mes voyages
      if (filter === 'all' || filter === 'perso') {
        if (day >= 28 && day <= 30) events.push({ label: 'Mon Séjour Chefchaouen', color: '#059669' });
      }

      // Maintenance
      if (filter === 'all' || filter === 'auto' || filter === 'immo') {
        if (day >= 22 && day <= 24) events.push({ label: 'Révision Range Rover', color: '#f59e0b' });
      }

      let badgesHtml = '';
      if (events.length > 0) {
        badgesHtml = events.slice(0, 2).map(ev => `
          <div style="font-size:0.68rem; font-weight:700; color:#fff; background:${ev.color}; padding:2px 4px; border-radius:4px; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${ev.label}
          </div>
        `).join('');
        if (events.length > 2) {
          badgesHtml += `<div style="font-size:0.65rem; color:#64748b; font-weight:700;">+${events.length - 2} autre(s)</div>`;
        }
      } else {
        badgesHtml = '<div style="font-size:0.72rem; color:#10b981; font-weight:600; margin-top:4px;">Disponible</div>';
      }

      html += `
        <div class="host-cal-day" style="padding:8px 6px; border-radius:8px; border:1px solid #e2e8f0; background:#fff; min-height:75px; display:flex; flex-direction:column; justify-content:flex-start; cursor:pointer;" onclick="alert('Jour ${day} Novembre 2026 : ${events.length} opération(s) enregistrée(s) sur ce créneau.')">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.85rem; font-weight:700; color:#0f172a;">${day}</span>
            ${events.length > 0 ? `<span style="width:7px; height:7px; border-radius:50%; background:#7c3aed;"></span>` : ''}
          </div>
          ${badgesHtml}
        </div>
      `;
    }

    grid.innerHTML = html;
  }
  window.renderMixedCalendarGrid = renderMixedCalendarGrid;

  function selectMixedThread(threadKey) {
    const titleEl = document.getElementById('mixedChatRecipient');
    const threadEl = document.getElementById('mixedChatThread');
    if (!titleEl || !threadEl) return;

    if (threadKey === 'maria') {
      titleEl.textContent = "Maria Fernandez (Voyageuse Penthouse Lusail)";
      threadEl.innerHTML = `
        <div style="align-self:flex-start; background:#f1f5f9; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;">
          Bonjour Karim ! Nous arrivons par le train Al Boraq à la gare Casa-Voyageurs vers 14h. Les clés seront-elles disponibles à l'accueil ?
        </div>
        <div style="align-self:flex-end; background:#1451f1; color:#fff; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;">
          Bonjour Maria ! Tout à fait, le gardien de la résidence a les clés en main et le code digicode vous a été transmis par SMS. Bon voyage !
        </div>
      `;
    } else if (threadKey === 'yassine') {
      titleEl.textContent = "Yassine El Amrani (Locataire Duster 4x4 - Aéroport RAK)";
      threadEl.innerHTML = `
        <div style="align-self:flex-start; background:#f1f5f9; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;">
          Bonjour Karim ! Vol atterri à Marrakech Terminal 1. Nous passons la douane et sortons au parking loueurs.
        </div>
        <div style="align-self:flex-end; background:#0284c7; color:#fff; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;">
          Parfait Yassine, notre agent Karim vous attend devant le panneau Atlas Rent Car avec les clés et le contrat prêt !
        </div>
      `;
    } else if (threadKey === 'support') {
      titleEl.textContent = "Support VIP Tiki Maroc (Profil Mixte)";
      threadEl.innerHTML = `
        <div style="align-self:flex-start; background:#f1f5f9; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;">
          Félicitations Karim ! Votre compte Profil Mixte a été certifié CNDP pour l'année 2026-2027. Vos reversements hébergements et voitures sont automatiquement regroupés.
        </div>
      `;
    }
  }
  window.selectMixedThread = selectMixedThread;

  function handleMixedSendMessage(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById('inputMixedChatMsg');
    const msg = (input ? input.value : '').trim();
    if (!msg) return;

    const thread = document.getElementById('mixedChatThread');
    if (thread) {
      const bubble = document.createElement('div');
      bubble.style.cssText = 'align-self:flex-end; background:#7c3aed; color:#fff; padding:10px 14px; border-radius:12px; max-width:75%; font-size:0.88rem;';
      bubble.textContent = msg;
      thread.appendChild(bubble);
      thread.scrollTop = thread.scrollHeight;
    }
    if (input) input.value = '';
  }
  window.handleMixedSendMessage = handleMixedSendMessage;

  function exportMixedConsolidatedReport() {
    const csvContent = "data:text/csv;charset=utf-8," +
      "Branche,Actif_Prestation,Client_Locataire,Periode,CA_Brut_MAD,Commission_MAD,Net_MAD,Statut\n" +
      "Immobilier,Riad Anour Medina,Sophie Martin,07-11-2026 au 12-11-2026,6000,480,5520,Confirme\n" +
      "Immobilier,Villa Palmeraie,Ahmed Berrada,14-11-2026 au 20-11-2026,16800,1344,15456,Confirme\n" +
      "Automobile,Toyota Land Cruiser,Marc Lefevre,12-11-2026 au 19-11-2026,12600,1512,11088,En cours\n" +
      "Automobile,Dacia Duster 4x4,Yassine El Amrani,14-11-2026 au 18-11-2026,1800,216,1584,En attente\n" +
      "Client_Voyage,Riad Chefchaouen,Karim El Mansouri,18-12-2026 au 22-12-2026,4800,0,4800,Reserve\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "rapport_consolide_profil_mixte_2026.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert("Rapport financier et opérationnel consolidé téléchargé avec succès !");
  }
  window.exportMixedConsolidatedReport = exportMixedConsolidatedReport;

  // Navigation Links Espace Profil Mixte
  document.getElementById('menuItemMixedDashboard')?.addEventListener('click', () => showView('view-mixed-dashboard'));
  document.getElementById('menuItemMixedDashboardLoggedOut')?.addEventListener('click', () => showView('view-mixed-dashboard'));
  document.getElementById('footerLinkMixedDash')?.addEventListener('click', () => showView('view-mixed-dashboard'));
  document.getElementById('btnMixedLogout')?.addEventListener('click', () => handleLogout());

  // Sidebar Profil Mixte Tabs
  document.querySelectorAll('#view-mixed-dashboard .dash-side-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.mixedTab;
      if (tab) switchMixedTab(tab);
    });
  });



  /* ==========================================================================
     SUPER-ADMINISTRATION ÉTENDUE : PÉRIMÈTRE, CONTENUS, PARAMÈTRES, FONCTIONS CRITIQUES
     ========================================================================== */

  // 1. Périmètre Attribué
  function handleAdminScopeChange(scope) {
    const scopeNames = {
      'global': 'National / Global (Super-Admin - Tous territoires)',
      'marrakech': 'Région Marrakech-Safi (Atlas & Tensift)',
      'casa': 'Région Casablanca-Settat (Grand Casablanca)',
      'nord': 'Région Tanger-Tétouan & Fès-Meknès (Nord)',
      'sud': 'Région Souss-Massa (Agadir, Taghazout & Sud)'
    };
    const name = scopeNames[scope] || scope;
    alert(`Périmètre administratif sélectionné :\n${name}\n\nLes listes d'annonces, réservations, utilisateurs et litiges sont désormais filtrées selon votre périmètre d'attribution.`);
    
    // Inscrire dans l'audit trail
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'SCOPE_SWITCH',
      `Bascule vers le périmètre administratif : ${name}`,
      '196.200.14.88 (Casa)'
    );
  }
  window.handleAdminScopeChange = handleAdminScopeChange;

  // 2. Sauvegarde de la Matrice RBAC
  function saveRbacPermissionsMatrix() {
    alert("Matrice des rôles et permissions (RBAC) enregistrée avec succès !\n\nLes privilèges d'accès pour les Super-Admins, Administrateurs Régionaux, Modérateurs et Gestionnaires ont été synchronisés et propagés sur l'infrastructure Tiki Maroc.");
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'RBAC_UPDATE',
      'Modification et scellement de la matrice granulaire des permissions et rôles (Dahir n° 09-08)',
      '196.200.14.88 (Casa)'
    );
  }
  window.saveRbacPermissionsMatrix = saveRbacPermissionsMatrix;

  // 3. Modération des Contenus & Avis
  function approveContentReview(id) {
    const pill = document.getElementById(`contentPill${id}`);
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Avis Validé';
    }
    alert("Avis voyageur vérifié et validé conforme aux conditions d'utilisation.");
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'CONTENT_APPROVE',
      `Approbation de l'avis voyageur #REV-${id} (Non-diffamatoire)`,
      '196.200.14.88 (Casa)'
    );
  }
  window.approveContentReview = approveContentReview;

  function maskContentReview(id) {
    const pill = document.getElementById(`contentPill${id}`);
    if (pill) {
      pill.className = 'badge-status-pill alert';
      pill.textContent = 'Avis Masqué';
    }
    alert("Avis masqué de la page publique de l'annonce pour non-conformité.");
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'CONTENT_MASK',
      `Masquage de l'avis voyageur #REV-${id} suite à signalement d'irrégularité`,
      '196.200.14.88 (Casa)'
    );
  }
  window.maskContentReview = maskContentReview;

  function cleanContentDescription(id) {
    const pill = document.getElementById(`contentPill${id}`);
    if (pill) {
      pill.className = 'badge-status-pill green';
      pill.textContent = 'Texte Nettoyé';
    }
    alert("Coordonnées privées masquées de la description. L'annonce est conforme.");
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'CONTENT_SANITIZE',
      `Suppression des données directes de contact sur l'annonce #LIS-${id}`,
      '196.200.14.88 (Casa)'
    );
  }
  window.cleanContentDescription = cleanContentDescription;

  function warnHostContent(id) {
    alert("Avertissement officiel envoyé au propriétaire par email et notification in-app.");
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'HOST_WARNING',
      `Émission d'un rappel aux règles de diffusion sur l'annonce #LIS-${id}`,
      '196.200.14.88 (Casa)'
    );
  }
  window.warnHostContent = warnHostContent;

  // 4. Paramètres Globaux
  function handleSaveGlobalSettings(e) {
    if (e && e.preventDefault) e.preventDefault();
    const commImmo = document.getElementById('settingCommImmo')?.value || '8';
    const commAuto = document.getElementById('settingCommAuto')?.value || '12';
    const commServ = document.getElementById('settingCommServices')?.value || '10';
    const releaseHours = document.getElementById('settingDepositReleaseHours')?.value || '72';

    alert(`Paramètres globaux de la plateforme enregistrés avec succès !\n\n- Commission Immo : ${commImmo}%\n- Commission Auto : ${commAuto}%\n- Commission Services : ${commServ}%\n- Délai mainlevée caution : ${releaseHours} heures\n\nConfiguration appliquée en temps réel.`);
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      'SYSTEM_CONFIG',
      `Mise à jour des commissions (${commImmo}% immo, ${commAuto}% auto) et délai caution (${releaseHours}h)`,
      '196.200.14.88 (Casa)'
    );
  }
  window.handleSaveGlobalSettings = handleSaveGlobalSettings;

  // 5. Fonctions Critiques & Journalisation Renforcée
  function openCriticalActionModal(actionType, actionLabel) {
    const modal = document.getElementById('modalCriticalAction');
    if (!modal) return;

    document.getElementById('criticalActionType').value = actionType;
    document.getElementById('criticalModalTitle').textContent = actionLabel;
    document.getElementById('criticalModalSub').textContent = `Fonction critique Super-Admin [${actionType}] : Authentification forte 2FA obligatoire.`;

    const targetInput = document.getElementById('criticalActionTarget');
    if (actionType === 'escrow_override') {
      targetInput.value = "#TK-8910 (Séquestre Villa Brise d'Océan 12 500 MAD)";
    } else if (actionType === 'ban_account') {
      targetInput.value = "Compte Agence LuxAuto SARL (ID: USR-8820)";
    } else if (actionType === 'revoke_license') {
      targetInput.value = "Agrément Loueur N° 2024-AUTO-418";
    } else if (actionType === 'maintenance_toggle') {
      targetInput.value = "Infrastructure Web & API Tiki.ma";
    } else if (actionType === 'seal_audit') {
      targetInput.value = "Registre d'Audit Global 2026 (Tous journaux)";
    }

    modal.style.display = 'flex';
  }
  window.openCriticalActionModal = openCriticalActionModal;

  function closeCriticalActionModal() {
    const modal = document.getElementById('modalCriticalAction');
    if (modal) modal.style.display = 'none';
  }
  window.closeCriticalActionModal = closeCriticalActionModal;

  function handleCriticalActionSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const actionType = document.getElementById('criticalActionType')?.value || 'CRITICAL_ACTION';
    const target = document.getElementById('criticalActionTarget')?.value || 'Cible';
    const reason = document.getElementById('criticalActionReason')?.value || 'Motif réglementaire Super-Admin';
    const code2FA = document.getElementById('criticalAction2FA')?.value || '123456';

    if (!code2FA || code2FA.length < 4) {
      alert("Veuillez saisir votre code de sécurité 2FA valide.");
      return;
    }

    // Génération d'une empreinte cryptographique SHA-256 simulée
    const randHex = Math.random().toString(16).substring(2, 10) + Math.random().toString(16).substring(2, 10);
    const sha256Hash = `SHA256:${randHex.toUpperCase()}`;

    // Insertion immédiate dans le journal d'audit immuable avec journalisation renforcée
    appendAuditLogRow(
      'admin@tiki.ma (Super-Admin)',
      `[CRITIQUE] ${actionType.toUpperCase()}`,
      `${target} · Motif : "${reason}" · Scellé [${sha256Hash}]`,
      '196.200.14.88 [2FA Validé]',
      true
    );

    closeCriticalActionModal();

    alert(`FONCTION CRITIQUE EXÉCUTÉE AVEC SUCCÈS !\n\nAction : ${actionType}\nCible : ${target}\nMotif consigné : ${reason}\nEmpreinte SHA-256 scellée : ${sha256Hash}\n\nJournalisation renforcée inscrite au registre immuable de sécurité.`);
  }
  window.handleCriticalActionSubmit = handleCriticalActionSubmit;

  // Helper pour ajouter une ligne au journal d'audit
  function appendAuditLogRow(operator, eventName, details, ipSession, isCritical = false) {
    const tbody = document.getElementById('tbodyAuditLogs');
    if (!tbody) return;

    const now = new Date();
    const dateStr = now.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' +
                    now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const tr = document.createElement('tr');
    if (isCritical) {
      tr.style.background = '#fef2f2';
    }
    tr.innerHTML = `
      <td>${dateStr}</td>
      <td><strong>${operator}</strong></td>
      <td><span class="admin-count-pill ${isCritical ? 'alert' : 'green'}" style="${isCritical ? 'background:#fee2e2; color:#dc2626; border:1px solid #fecaca; font-weight:800;' : ''}">${eventName}</span></td>
      <td>${details}</td>
      <td><code>${ipSession}</code></td>
    `;
    tbody.prepend(tr);
  }
  window.appendAuditLogRow = appendAuditLogRow;



  /* ==========================================================================
     MINI CRM CLIENTS : CONCIERGERIE IMMOBILIÈRE & LOUEUR AUTOMOBILE
     ========================================================================== */
  const crmDatabase = {
    host: {
      'hc-1': {
        name: 'Sophie Martin',
        city: 'Paris, France',
        phone: '+33 6 12 34 56 78',
        email: 'sophie.martin@email.fr',
        doc: 'Passeport 21FC89104 (Valide 2030)',
        ltv: '24 500 MAD (3 séjours)',
        badge: 'VIP Or · Soin extrême',
        badgeClass: 'green',
        notes: "Client modèle. Préfère l'eau fraîche et les fruits secs à l'arrivée. Ne fume jamais, laisse les lieux impeccables. Code promo privilège de 10% pour toute réservation directe."
      },
      'hc-2': {
        name: 'Ahmed Berrada',
        city: 'Casablanca, Maroc',
        phone: '+212 6 61 88 99 00',
        email: 'ahmed.berrada@holding.ma',
        doc: 'CIN BK489211 (Valide 2032)',
        ltv: '33 600 MAD (2 séjours)',
        badge: 'Client Régulier',
        badgeClass: 'blue',
        notes: "Chef d'entreprise. Séjours en famille à la Villa Palmeraie Agadir. Demande systématiquement le ménage quotidien et la mise en route anticipée du chauffage piscine."
      },
      'hc-3': {
        name: 'Maria Fernandez',
        city: 'Madrid, Espagne',
        phone: '+34 689 11 22 33',
        email: 'm.fernandez@madrid.es',
        doc: 'Passeport ESP441098 (Valide 2028)',
        ltv: '4 750 MAD (1er séjour)',
        badge: 'Nouveau Voyageur',
        badgeClass: 'green',
        notes: "Voyage d'affaires à Casablanca (Penthouse Lusail Gauthier). Demande confirmation digicode par SMS avant 14h."
      },
      'hc-4': {
        name: 'Thomas Dupont',
        city: 'Lyon, France',
        phone: '+33 7 88 12 34 56',
        email: 't.dupont@consulting.fr',
        doc: 'Passeport 19FR77123 (Valide 2027)',
        ltv: '12 500 MAD (1 séjour)',
        badge: 'Vigilance · Exigeant',
        badgeClass: 'orange',
        notes: "A formulé une réclamation suite à une panne temporaire de climatisation. Arbitrage effectué par Tiki Guard (1 500 MAD de geste accordé). À accueillir avec attention particulière."
      }
    },
    car: {
      'cc-1': {
        name: 'Marc Lefevre',
        city: 'Genève, Suisse',
        phone: '+33 6 12 34 56 78',
        email: 'marc.lefevre@swiss.ch',
        doc: 'Permis CH-890214 · Expire 2031 (12 ans permis)',
        ltv: '38 400 MAD (4 locations)',
        badge: 'Conducteur VIP · 0 Sinistre',
        badgeClass: 'green',
        notes: "Conducteur d'exception. Ne loue que les grands 4x4 (Toyota Land Cruiser 300). Restitue toujours le véhicule lavé avec le plein de carburant vérifié. 0 PV, 0 rayure."
      },
      'cc-2': {
        name: 'Yassine El Amrani',
        city: 'Rabat, Maroc',
        phone: '+212 6 61 23 45 67',
        email: 'yassine.amrani@gmail.com',
        doc: 'Permis MA-14/89012 · Expire 2029 (6 ans permis)',
        ltv: '7 200 MAD (2 locations)',
        badge: 'Conducteur Vérifié',
        badgeClass: 'blue',
        notes: "Location SUV Duster 4x4 pour déplacement professionnel Marrakech. Empreinte de caution 10 000 MAD CMI active et libérée sans encombre."
      },
      'cc-3': {
        name: 'Sarah Benjelloun',
        city: 'Casablanca, Maroc',
        phone: '+212 6 70 89 12 34',
        email: 'sarah.benj@finance.ma',
        doc: 'Permis MA-22/33410 · Expire 2030 (4 ans permis)',
        ltv: '3 200 MAD (1 location en cours)',
        badge: 'PV Radar en Attente (300 MAD)',
        badgeClass: 'orange',
        notes: "Flashée au radar fixe A1 le 10/11 à 138 km/h. Amende de 300 MAD imputée sur son dossier pour retenue sur caution ou paiement direct NARSA."
      },
      'cc-4': {
        name: 'Mehdi Tazi',
        city: 'Tanger, Maroc',
        phone: '+212 6 63 99 88 77',
        email: 'm.tazi@pro-tanger.ma',
        doc: 'Permis MA-10/77889 · Signalement Réseau',
        ltv: '0 MAD',
        badge: 'Blacklisté · Risque Fraude',
        badgeClass: 'alert',
        notes: "Tentative de sous-location illégale d'un véhicule de luxe à un tiers non déclaré en 2025. Signalé au réseau des agences de location de voitures du Maroc."
      }
    }
  };

  let activeCrmModalContact = null;
  let activeCrmModalType = 'host';

  // --- FILTRES RECHERCHE CRM HÔTE ---
  function filterHostCrmContacts() {
    const q = (document.getElementById('hostCrmSearchInput')?.value || '').toLowerCase().trim();
    const seg = document.getElementById('hostCrmSegmentFilter')?.value || 'all';

    const tbody = document.querySelector('#tableHostCrm tbody');
    if (!tbody) return;

    tbody.querySelectorAll('tr').forEach(tr => {
      const text = tr.textContent.toLowerCase();
      const trSeg = tr.dataset.segment || '';
      let match = true;
      if (q && !text.includes(q)) match = false;
      if (seg !== 'all' && trSeg !== seg) match = false;
      tr.style.display = match ? '' : 'none';
    });
  }
  window.filterHostCrmContacts = filterHostCrmContacts;

  // --- FILTRES RECHERCHE CRM LOUEUR AUTO ---
  function filterCarCrmContacts() {
    const q = (document.getElementById('carCrmSearchInput')?.value || '').toLowerCase().trim();
    const seg = document.getElementById('carCrmSegmentFilter')?.value || 'all';

    const tbody = document.querySelector('#tableCarCrm tbody');
    if (!tbody) return;

    tbody.querySelectorAll('tr').forEach(tr => {
      const text = tr.textContent.toLowerCase();
      const trSeg = tr.dataset.segment || '';
      let match = true;
      if (q && !text.includes(q)) match = false;
      if (seg !== 'all' && trSeg !== seg) match = false;
      tr.style.display = match ? '' : 'none';
    });
  }
  window.filterCarCrmContacts = filterCarCrmContacts;

  // --- OUVERTURE FICHE CLIENT 360° ---
  function openCrmContactDetails(contactId, type) {
    activeCrmModalContact = contactId;
    activeCrmModalType = type || 'host';
    const contact = (crmDatabase[activeCrmModalType] && crmDatabase[activeCrmModalType][contactId]) ? crmDatabase[activeCrmModalType][contactId] : null;
    if (!contact) {
      alert("Fiche client introuvable.");
      return;
    }

    const modal = document.getElementById('modalCrmContactDetails');
    if (!modal) return;

    const initials = contact.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    document.getElementById('crmModalAvatar').textContent = initials;
    document.getElementById('crmModalName').textContent = contact.name;
    document.getElementById('crmModalCity').textContent = contact.city;
    document.getElementById('crmModalPhone').textContent = contact.phone;
    document.getElementById('crmModalEmail').textContent = contact.email;
    document.getElementById('crmModalDoc').textContent = contact.doc;
    document.getElementById('crmModalLtv').textContent = contact.ltv;
    document.getElementById('crmModalNotes').value = contact.notes;

    const badgeEl = document.getElementById('crmModalBadge');
    badgeEl.textContent = contact.badge;
    badgeEl.className = `badge-status-pill ${contact.badgeClass}`;

    const btnWhatsApp = document.getElementById('crmBtnWhatsApp');
    if (btnWhatsApp) {
      btnWhatsApp.onclick = () => sendDirectWhatsApp(contact.phone, contact.name, 'Échange Conciergerie Tiki Maroc');
    }

    modal.style.display = 'flex';
  }
  window.openCrmContactDetails = openCrmContactDetails;

  function closeCrmContactDetails() {
    const modal = document.getElementById('modalCrmContactDetails');
    if (modal) modal.style.display = 'none';
  }
  window.closeCrmContactDetails = closeCrmContactDetails;

  function saveCrmContactNotes() {
    const newNotes = document.getElementById('crmModalNotes')?.value || '';
    if (activeCrmModalContact && crmDatabase[activeCrmModalType] && crmDatabase[activeCrmModalType][activeCrmModalContact]) {
      crmDatabase[activeCrmModalType][activeCrmModalContact].notes = newNotes;
    }
    alert("Notes confidentielles enregistrées avec succès dans la fiche CRM !");
  }
  window.saveCrmContactNotes = saveCrmContactNotes;

  // --- MODAL NOUVEAU CONTACT / LEAD ---
  function openCrmNewContactModal(type) {
    const modal = document.getElementById('modalCrmNewContact');
    if (!modal) return;

    document.getElementById('crmNewType').value = type || 'host';
    const titleEl = document.getElementById('crmNewModalTitle');
    if (titleEl) {
      titleEl.textContent = (type === 'car') ? "Ajouter un Conducteur CRM (Agence Auto)" : "Ajouter un Voyageur CRM (Conciergerie Immo)";
    }

    modal.style.display = 'flex';
  }
  window.openCrmNewContactModal = openCrmNewContactModal;

  function closeCrmNewContactModal() {
    const modal = document.getElementById('modalCrmNewContact');
    if (modal) modal.style.display = 'none';
  }
  window.closeCrmNewContactModal = closeCrmNewContactModal;

  function handleCrmNewContactSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const type = document.getElementById('crmNewType')?.value || 'host';
    const name = document.getElementById('crmNewName')?.value || 'Nouveau Client';
    const phone = document.getElementById('crmNewPhone')?.value || '+212 6 00 00 00 00';
    const email = document.getElementById('crmNewEmail')?.value || 'client@email.com';
    const doc = document.getElementById('crmNewDoc')?.value || 'CIN / Permis';
    const segment = document.getElementById('crmNewSegment')?.value || 'prospect';
    const notes = document.getElementById('crmNewNotes')?.value || '';

    const newId = (type === 'car' ? 'cc-' : 'hc-') + Date.now();
    const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

    // Ajouter à la base
    if (!crmDatabase[type]) crmDatabase[type] = {};
    crmDatabase[type][newId] = {
      name: name,
      city: 'Maroc',
      phone: phone,
      email: email,
      doc: doc,
      ltv: '0 MAD (Lead entrant)',
      badge: (segment === 'vip') ? 'Client VIP' : (segment === 'prospect' ? 'Nouveau Prospect' : 'Client Régulier'),
      badgeClass: (segment === 'vip') ? 'green' : (segment === 'prospect' ? 'orange' : 'blue'),
      notes: notes
    };

    // Insérer dans le tableau correspondant
    const tableId = (type === 'car') ? '#tableCarCrm tbody' : '#tableHostCrm tbody';
    const tbody = document.querySelector(tableId);
    if (tbody) {
      const tr = document.createElement('tr');
      tr.dataset.contactId = newId;
      tr.dataset.segment = segment;
      tr.innerHTML = `
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:36px; height:36px; border-radius:50%; background:#eff6ff; color:#1451f1; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:0.85rem;">
              ${initials}
            </div>
            <div>
              <strong style="color:#0f172a; display:block;">${name}</strong>
              <span style="font-size:0.75rem; color:#64748b;">Maroc · Créé récemment</span>
            </div>
          </div>
        </td>
        <td>
          <div style="display:flex; flex-direction:column; gap:2px;">
            <a href="https://wa.me/${phone.replace(/[^0-9]/g, '')}" target="_blank" style="font-size:0.82rem; color:#059669; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; gap:4px;">
              <span style="width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block;"></span>
              ${phone}
            </a>
            <span style="font-size:0.75rem; color:#64748b;">${email}</span>
          </div>
        </td>
        <td><span style="font-size:0.8rem; font-family:monospace; color:#334155;">${doc}</span></td>
        <td><strong style="color:#1451f1; font-size:0.82rem;">Nouveau Contact</strong></td>
        <td>
          <strong style="color:#0f172a;">0 MAD</strong>
          <span style="font-size:0.72rem; color:#64748b; display:block;">Prospect actif</span>
        </td>
        <td><span class="badge-status-pill ${segment === 'vip' ? 'green' : (segment === 'prospect' ? 'orange' : 'blue')}">${segment === 'vip' ? 'Client VIP' : (segment === 'prospect' ? 'Nouveau Prospect' : 'Client Régulier')}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-dash-action" onclick="openCrmContactDetails('${newId}', '${type}')">Fiche 360°</button>
            <button class="btn-dash-action" style="color:#059669; border-color:#a7f3d0;" onclick="sendDirectWhatsApp('${phone}', '${name}', 'Offre Bienvenue Tiki Maroc')">WhatsApp</button>
          </div>
        </td>
      `;
      tbody.prepend(tr);
    }

    // Mettre à jour KPI
    const kpiId = (type === 'car') ? 'carCrmKpiTotal' : 'hostCrmKpiTotal';
    const kpi = document.getElementById(kpiId);
    if (kpi) {
      const current = parseInt(kpi.textContent) || 40;
      kpi.textContent = `${current + 1} Clients`;
    }

    closeCrmNewContactModal();
    alert(`Contact "${name}" ajouté avec succès au Mini CRM !\nNuméro WhatsApp : ${phone}\nFiche créée et prête pour les relances.`);
  }
  window.handleCrmNewContactSubmit = handleCrmNewContactSubmit;

  // --- ACTIONS OPÉRATIONNELLES MAROC ---
  function sendDirectWhatsApp(phone, clientName, subject) {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const defaultMsg = encodeURIComponent(`Bonjour ${clientName},\nConciergerie Tiki Maroc à votre écoute au sujet de : ${subject}.\nComment pouvons-nous vous assister aujourd'hui ?`);
    const waUrl = `https://wa.me/${cleanPhone}?text=${defaultMsg}`;
    window.open(waUrl, '_blank');
  }
  window.sendDirectWhatsApp = sendDirectWhatsApp;

  function exportCrmContactsCSV(type) {
    let csv = "Nom,Ville,Telephone,Email,Document,LTV_MAD,Statut\n";
    const data = crmDatabase[type] || {};
    for (const key in data) {
      const c = data[key];
      csv += `"${c.name}","${c.city}","${c.phone}","${c.email}","${c.doc}","${c.ltv}","${c.badge}"\n`;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crm_clients_${type}_tiki_2026.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    alert(`Exportation du fichier CRM (${type.toUpperCase()}) téléchargée avec succès !`);
  }
  window.exportCrmContactsCSV = exportCrmContactsCSV;

  function exportDgsnPoliceFile(ref) {
    alert(`Génération de la Fiche Individuelle de Police DGSN [${ref}] :\n\n- Nom, Prénom, Nationalité et N° Passeport vérifiés CNDP\n- Date d'arrivée et d'hébergement horodatée\n\nFiche officielle prête pour transmission à la Sûreté Nationale / Gendarmerie Royale.`);
  }
  window.exportDgsnPoliceFile = exportDgsnPoliceFile;

  function imputeSpeedTicket(pvRef) {
    if (confirm(`Confirmer l'imputation du PV Radar NARSA [${pvRef}] ?\n\nMontant : 300 MAD\nConducteur identifié au moment du flash : Sarah Benjelloun\n\nUn avis officiel et le justificatif d'amende seront transmis au conducteur pour retenue sur caution ou paiement CMI.`)) {
      alert(`PV Radar [${pvRef}] imputé avec succès au conducteur !\nLe dossier a été transmis à la NARSA et la retenue de 300 MAD a été programmée sur la caution CMI.`);
    }
  }
  window.imputeSpeedTicket = imputeSpeedTicket;

  function toggleBlacklistContact(id) {
    if (confirm("Attention : Confirmer le signalement et le blocage préventif de ce profil sur le réseau ?")) {
      alert("Profil marqué comme non éligible aux réservations automatiques. Une vérification manuelle sera requise pour toute future demande.");
    }
  }
  window.toggleBlacklistContact = toggleBlacklistContact;


  /* ==========================================================================
     MESSAGERIE FLOTTANTE STYLE LINKEDIN (DOCK BAS-DROITE & POPUP CONVERSATIONS)
     ========================================================================== */
  const liMsgThreads = {
    karim: {
      id: 'karim',
      avatar: 'KE',
      color: 'linear-gradient(135deg,#1451f1,#0284c7)',
      name: 'Karim El Mansouri',
      role: 'Hôte · Riad Anour Marrakech',
      time: '14:32',
      unread: 1,
      online: true,
      autoReply: "Parfait ! Je confirme la disponibilité et l'accueil personnalisé à votre arrivée.",
      messages: [
        { text: "Marhaban ! À quelle heure prévoyez-vous votre arrivée au Riad Anour ?", sent: false },
        { text: "Bonjour Karim, notre vol arrive à Marrakech Menara vers 14h30.", sent: true },
        { text: "Très bien, le thé à la menthe et les clés vous attendront dès 15h15.", sent: false }
      ]
    },
    agadir: {
      id: 'agadir',
      avatar: 'AP',
      color: 'linear-gradient(135deg,#0284c7,#0369a1)',
      name: 'Agadir Prestige Cars',
      role: 'Loueur · Porsche Cayenne AGA',
      time: '13:15',
      unread: 1,
      online: true,
      autoReply: "Bien reçu ! Notre chauffeur sera au Terminal Arrivées AGA avec le contrat prêt.",
      messages: [
        { text: "Salam, votre permis B et votre CIN ont été validés pour la location à l'aéroport AGA.", sent: false },
        { text: "Super, est-ce que la remise des clés se fait devant le Terminal 1 ?", sent: true },
        { text: "Oui, livraison aéroport gratuite incluse avec pancarte nominative.", sent: false }
      ]
    },
    sophie: {
      id: 'sophie',
      avatar: 'SM',
      color: 'linear-gradient(135deg,#059669,#10b981)',
      name: 'Sophie Martin',
      role: 'Voyageuse VIP · Séjour 15-20 Nov',
      time: 'Hier',
      unread: 0,
      online: true,
      autoReply: "Merci beaucoup ! Nous avons hâte d'arriver à Marrakech.",
      messages: [
        { text: "Bonjour, pouvez-vous m'envoyer le point GPS exact du Riad dans la Médina ?", sent: false },
        { text: "Bonjour Sophie, je viens de vous partager la position GPS et le code d'accès.", sent: true }
      ]
    },
    sarah: {
      id: 'sarah',
      avatar: 'SB',
      color: 'linear-gradient(135deg,#d97706,#f59e0b)',
      name: 'Sarah Benjelloun',
      role: 'Conductrice · Renault Clio 5',
      time: 'Hier',
      unread: 0,
      online: false,
      autoReply: "D'accord, merci pour la précision concernant le PV radar et le reçu CMI.",
      messages: [
        { text: "Bonjour Sarah, un avis radar NARSA (300 MAD) concerne le 10/11 sur A1.", sent: true },
        { text: "Bien noté, vous pouvez effectuer la retenue sur la pré-autorisation CMI.", sent: false }
      ]
    },
    marc: {
      id: 'marc',
      avatar: 'ML',
      color: 'linear-gradient(135deg,#4f46e5,#6366f1)',
      name: 'Marc Lefevre',
      role: 'Conducteur VIP · Land Cruiser',
      time: '10 Nov',
      unread: 0,
      online: true,
      autoReply: "Parfait, merci pour la réactivité de l'équipe Atlas Rent Car !",
      messages: [
        { text: "Bonjour Marc, votre Toyota Land Cruiser 300 est préparé au parking P1 CMN.", sent: true }
      ]
    },
    support: {
      id: 'support',
      avatar: 'TK',
      color: 'linear-gradient(135deg,#0f172a,#334155)',
      name: 'Support Tiki Maroc 24/7',
      role: 'Conciergerie & Tiki Guard',
      time: '09 Nov',
      unread: 0,
      online: true,
      autoReply: "Votre conseiller Tiki Guard a bien pris en charge votre message. Réponse sous 5 min.",
      messages: [
        { text: "Bienvenue sur la messagerie instantanée Tiki.ma. Notre équipe est disponible 24/7.", sent: false }
      ]
    }
  };

  let liMsgFilterTab = 'all';
  let liMsgActiveId = null;

  function updateLiMsgUnreadBadge() {
    const total = Object.values(liMsgThreads).reduce((sum, t) => sum + (t.unread || 0), 0);
    const badge = document.getElementById('liMsgTotalUnread');
    if (badge) {
      badge.textContent = total;
      badge.style.display = total > 0 ? 'inline-flex' : 'none';
    }
  }

  function renderLiMsgThreads() {
    const listEl = document.getElementById('liMsgThreadList');
    if (!listEl) return;
    const q = (document.getElementById('liMsgSearchInput')?.value || '').toLowerCase().trim();

    listEl.innerHTML = '';
    const threads = Object.values(liMsgThreads).filter(t => {
      if (liMsgFilterTab === 'unread' && !t.unread) return false;
      if (q) {
        const lastMsg = t.messages[t.messages.length - 1]?.text || '';
        const haystack = `${t.name} ${t.role} ${lastMsg}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (threads.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.style.cssText = 'padding:28px 16px; text-align:center; color:#64748b; font-size:0.82rem;';
      emptyDiv.textContent = liMsgFilterTab === 'unread' ? 'Aucun message non lu.' : 'Aucune discussion trouvée.';
      listEl.appendChild(emptyDiv);
      updateLiMsgUnreadBadge();
      return;
    }

    threads.forEach(t => {
      const lastMsg = t.messages[t.messages.length - 1]?.text || 'Démarrer une conversation';
      const item = document.createElement('div');
      item.className = 'li-msg-thread-item' + (t.unread ? ' unread' : '') + (liMsgActiveId === t.id ? ' active' : '');
      item.onclick = () => openLiMsgThread(t.id);

      item.innerHTML = `
        <div class="li-msg-avatar-wrap">
          <div class="li-msg-avatar-circle" style="background:${t.color};">${t.avatar}</div>
          ${t.online ? '<span class="li-msg-online-dot"></span>' : ''}
        </div>
        <div class="li-msg-thread-meta">
          <div class="li-msg-thread-top">
            <span class="li-msg-thread-name"></span>
            <span class="li-msg-thread-time"></span>
          </div>
          <div class="li-msg-thread-role"></div>
          <div class="li-msg-thread-preview"></div>
        </div>
      `;
      item.querySelector('.li-msg-thread-name').textContent = t.name;
      item.querySelector('.li-msg-thread-time').textContent = t.time;
      item.querySelector('.li-msg-thread-role').textContent = t.role;
      item.querySelector('.li-msg-thread-preview').textContent = lastMsg;

      listEl.appendChild(item);
    });

    updateLiMsgUnreadBadge();
  }

  function renderLiMsgPopupMessages() {
    const box = document.getElementById('liMsgPopupMessages');
    if (!box) return;
    box.innerHTML = '';

    const thread = liMsgActiveId ? liMsgThreads[liMsgActiveId] : null;
    if (!thread) {
      const hint = document.createElement('div');
      hint.style.cssText = 'margin:auto; text-align:center; color:#64748b; font-size:0.82rem; padding:18px;';
      hint.textContent = 'Sélectionnez un contact ci-dessus pour démarrer une discussion instantanée.';
      box.appendChild(hint);
      return;
    }

    thread.messages.forEach(m => {
      const bubble = document.createElement('div');
      bubble.className = `li-msg-bubble ${m.sent ? 'sent' : 'received'}`;
      bubble.textContent = m.text;
      box.appendChild(bubble);
    });
    box.scrollTop = box.scrollHeight;
  }

  window.toggleLiMsgDock = function(e) {
    if (e) e.stopPropagation();
    const dock = document.getElementById('liMsgDock');
    const menu = document.getElementById('liMsgMoreMenu');
    if (menu) menu.classList.remove('open');
    if (!dock) return;
    dock.classList.toggle('expanded');
    if (dock.classList.contains('expanded')) {
      renderLiMsgThreads();
    }
  };

  window.toggleLiMsgMoreMenu = function(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('liMsgMoreMenu');
    if (menu) menu.classList.toggle('open');
  };

  window.setLiMsgTab = function(tab) {
    liMsgFilterTab = tab === 'unread' ? 'unread' : 'all';
    document.getElementById('liMsgTabAll')?.classList.toggle('active', liMsgFilterTab === 'all');
    document.getElementById('liMsgTabUnread')?.classList.toggle('active', liMsgFilterTab === 'unread');
    const dock = document.getElementById('liMsgDock');
    if (dock && !dock.classList.contains('expanded')) dock.classList.add('expanded');
    renderLiMsgThreads();
  };

  window.filterLiMsgThreads = function() {
    renderLiMsgThreads();
  };

  window.markAllLiMsgRead = function() {
    Object.values(liMsgThreads).forEach(t => { t.unread = 0; });
    document.getElementById('liMsgMoreMenu')?.classList.remove('open');
    renderLiMsgThreads();
  };

  window.openLiMsgFullInbox = function() {
    document.getElementById('liMsgMoreMenu')?.classList.remove('open');
    if (state.userRole === 'host') {
      showView('view-host-dashboard');
      switchHostTab('host-pane-messages');
    } else if (state.userRole === 'car_host') {
      showView('view-car-dashboard');
      switchCarTab('car-pane-messages');
    } else {
      showView('view-client-dashboard');
      switchDashTab('pane-messages');
    }
  };

  window.openLiMsgThread = function(id) {
    const thread = liMsgThreads[id];
    if (!thread) return;
    liMsgActiveId = id;
    thread.unread = 0;

    document.getElementById('liMsgNewRecipientBar')?.classList.remove('open');

    const avatarEl = document.getElementById('liMsgPopupAvatar');
    const nameEl = document.getElementById('liMsgPopupName');
    const roleEl = document.getElementById('liMsgPopupRole');
    if (avatarEl) {
      avatarEl.textContent = thread.avatar;
      avatarEl.style.background = thread.color;
    }
    if (nameEl) nameEl.textContent = thread.name;
    if (roleEl) roleEl.textContent = thread.role;

    const popup = document.getElementById('liMsgChatPopup');
    if (popup) {
      popup.classList.add('open');
      popup.classList.remove('minimized');
    }
    renderLiMsgPopupMessages();
    renderLiMsgThreads();
    document.getElementById('liMsgPopupInput')?.focus();
  };

  window.openLiMsgCompose = function(e) {
    if (e) e.stopPropagation();
    document.getElementById('liMsgMoreMenu')?.classList.remove('open');
    const popup = document.getElementById('liMsgChatPopup');
    const bar = document.getElementById('liMsgNewRecipientBar');
    const selectEl = document.getElementById('liMsgRecipientSelect');
    if (selectEl) selectEl.value = '';

    document.getElementById('liMsgPopupAvatar').textContent = '+';
    document.getElementById('liMsgPopupName').textContent = 'Nouveau message';
    document.getElementById('liMsgPopupRole').textContent = 'Messagerie directe Tiki.ma';
    liMsgActiveId = null;

    if (bar) bar.classList.add('open');
    if (popup) {
      popup.classList.add('open');
      popup.classList.remove('minimized');
    }
    renderLiMsgPopupMessages();
  };

  window.selectLiMsgNewRecipient = function(id) {
    if (id && liMsgThreads[id]) {
      openLiMsgThread(id);
    }
  };

  window.toggleLiMsgPopupMinimize = function() {
    const popup = document.getElementById('liMsgChatPopup');
    if (popup) popup.classList.toggle('minimized');
  };

  window.closeLiMsgPopup = function() {
    const popup = document.getElementById('liMsgChatPopup');
    if (popup) popup.classList.remove('open');
    liMsgActiveId = null;
    renderLiMsgThreads();
  };

  window.sendLiMsgQuickText = function(text) {
    const input = document.getElementById('liMsgPopupInput');
    if (!input) return;
    input.value = text;
    if (liMsgActiveId) {
      handleLiMsgSubmit();
    } else {
      input.focus();
    }
  };

  window.handleLiMsgSubmit = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    const input = document.getElementById('liMsgPopupInput');
    const text = input?.value?.trim();
    if (!text) return;

    if (!liMsgActiveId) {
      liMsgActiveId = 'support';
      openLiMsgThread('support');
    }

    const thread = liMsgThreads[liMsgActiveId];
    if (!thread) return;

    thread.messages.push({ text, sent: true });
    thread.time = "À l'instant";
    if (input) input.value = '';
    renderLiMsgPopupMessages();
    renderLiMsgThreads();

    const targetId = thread.id;
    setTimeout(() => {
      const t = liMsgThreads[targetId];
      if (!t) return;
      t.messages.push({ text: t.autoReply, sent: false });
      t.time = "À l'instant";
      if (liMsgActiveId === targetId) {
        renderLiMsgPopupMessages();
      } else {
        t.unread = (t.unread || 0) + 1;
      }
      renderLiMsgThreads();
    }, 850);
  };

  document.addEventListener('click', (e) => {
    const moreBtn = document.getElementById('liMsgMoreBtn');
    const moreMenu = document.getElementById('liMsgMoreMenu');
    if (moreMenu?.classList.contains('open') && !moreMenu.contains(e.target) && !moreBtn?.contains(e.target)) {
      moreMenu.classList.remove('open');
    }
  });


  // Rendu initial avec persistance de session
  loadSessionState();
  initAllCustomSelects();
  updateAuthUI();
  initModerationSystem();
  renderAllCarousels();
  renderCatalogLodgings();
  renderCatalogCars();
  renderServicesList();
  renderDashFavorites();
  renderChatMessages();
  renderLiMsgThreads();
  updateFavCounts();

  // Restaurer la vue active après rafraîchissement F5
  let initialView = state.currentView || 'view-home';
  if (window.location.hash && document.getElementById(window.location.hash.substring(1))) {
    initialView = window.location.hash.substring(1);
  }
  if (initialView && initialView !== 'view-home' && document.getElementById(initialView)) {
    showView(initialView);
  }

  // Écouteur pour la navigation par hash
  window.addEventListener('hashchange', () => {
    const hashView = window.location.hash.substring(1);
    if (hashView && document.getElementById(hashView) && hashView !== state.currentView) {
      showView(hashView);
    }
  });
});
