import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, useToast, DEMO_ACCOUNTS } from '../store';
import { authApi } from '../services';

export const AuthPage = ({ initialMode = 'signup', initialRole = 'traveler', navigate: propNavigate }) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { login, register, loginDemo, user, isAuthenticated, logout } = useAuth();

  const urlMode = searchParams.get('mode');
  const urlRole = searchParams.get('role');

  const parsedMode = urlMode || (typeof initialMode === 'object' ? initialMode.mode : initialMode) || 'signup';
  // "Créer un compte" / signup -> 1 (Je loue mon bien), "Connexion" / login -> 0 (Je voyage)
  const defaultSegForMode = parsedMode === 'login' ? 0 : 1;
  const initialRoleSeg = urlRole ? (urlRole === 'host' ? 1 : 0) : defaultSegForMode;

  const [mode, setMode] = useState(parsedMode);
  const [segActive, setSegActive] = useState(initialRoleSeg);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  // When coming from "Devenir hôte" -> "Connexion", hide the segment selector
  const hideSeg = (searchParams.get('hideSeg') === 'true' || urlRole === 'host') && mode === 'login';

  // Sync mode and role with URL / prop changes
  useEffect(() => {
    const currentMode = urlMode || (typeof initialMode === 'object' ? initialMode.mode : initialMode) || 'signup';
    setMode(currentMode);
    if (urlRole) {
      setSegActive(urlRole === 'host' ? 1 : 0);
    } else {
      setSegActive(currentMode === 'login' ? 0 : 1);
    }
  }, [urlMode, urlRole, initialMode, initialRole]);

  const s = mode === 'signup';

  const toggleMode = (e) => {
    e.preventDefault();
    setMode((prev) => {
      const nextMode = prev === 'signup' ? 'login' : 'signup';
      // When switching to signup: default to "Je loue mon bien" (1)
      // When switching to login: default to "Je voyage" (0)
      setSegActive(nextMode === 'login' ? 0 : 1);
      return nextMode;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      showToast('Veuillez compléter les champs signalés');
      return;
    }

    if (password.length < 8) {
      showToast('Le mot de passe doit comporter au moins 8 caractères');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const normalizedEmail = cleanEmail === 'mmo@tiki.ma' ? 'immo@tiki.ma' : cleanEmail;
    const cleanPassword = password.trim();

    // ==========================================
    // 1. Mode Inscription (Signup)
    // ==========================================
    if (s) {
      if (!fullName.trim()) {
        showToast('Veuillez renseigner votre nom complet');
        return;
      }
      if (!acceptTerms) {
        showToast('Veuillez accepter les CGU');
        return;
      }

      // Vérifier si l'email existe déjà dans les comptes démo
      const isDemoEmail = Object.values(DEMO_ACCOUNTS).some(
        (acc) => acc.email.toLowerCase() === normalizedEmail
      );

      // Vérifier si l'email existe déjà dans les utilisateurs inscrits
      let registeredUsers = [];
      try {
        registeredUsers = JSON.parse(localStorage.getItem('tiki_registered_users') || '[]');
      } catch {
        registeredUsers = [];
      }

      const isRegistered = registeredUsers.some(
        (u) => u.email.toLowerCase() === normalizedEmail
      );

      if (isDemoEmail || isRegistered) {
        showToast('Cet email est déjà utilisé. Veuillez vous connecter.');
        return;
      }

      // Détection du rôle choisi
      let newRole = segActive === 1 ? 'immo' : 'user';
      if (normalizedEmail.includes('admin')) newRole = 'admin';
      else if (normalizedEmail.includes('auto')) newRole = 'auto';

      const newUser = {
        id: Date.now(),
        name: fullName.trim(),
        email: normalizedEmail,
        password: cleanPassword,
        role: newRole,
      };

      // Envoi de la requête d'inscription via Axios vers Laravel (POST /api/auth/register)
      try {
        const apiResponse = await authApi.register({
          fullName: newUser.name,
          name: newUser.name,
          email: newUser.email,
          password: cleanPassword,
          role: newUser.role,
        });
        if (apiResponse?.user?.id) {
          newUser.id = apiResponse.user.id;
        }
        if (apiResponse?.token) {
          newUser.token = apiResponse.token;
        }
      } catch (err) {
        console.error('[Axios Auth Register]', err);
      }

      registeredUsers.push(newUser);
      try {
        localStorage.setItem('tiki_registered_users', JSON.stringify(registeredUsers));
      } catch (err) {
        console.error('Erreur stockage utilisateur:', err);
      }

      register({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        token: newUser.token,
      });

      showToast('Compte créé — bienvenue chez Tiki !');

      if (navigate) {
        setTimeout(() => {
          navigate(`/dashboard/${newRole}`);
        }, 350);
      }
      return;
    }

    // ==========================================
    // 2. Mode Connexion (Login) : Appel API Réel Laravel
    // ==========================================
    try {
      // 1. Appel API Laravel (POST /api/login ou /api/auth/login)
      const res = await authApi.login(normalizedEmail, cleanPassword);
      if (res && (res.token || res.user || res.success)) {
        const token = res.token || res.data?.token;
        if (token) {
          localStorage.setItem('token', token);
          localStorage.setItem('auth_token', token);
        }

        const returnedUser = res.user || {};
        const rawRole = returnedUser.role || (segActive === 1 ? 'host' : 'traveler');

        // Redirection ciblée selon le rôle
        let targetRoute = '/dashboard/user';
        if (rawRole === 'host' || rawRole === 'immo') targetRoute = '/dashboard/immo';
        else if (rawRole === 'auto') targetRoute = '/dashboard/auto';
        else if (rawRole === 'traveler' || rawRole === 'user') targetRoute = '/dashboard/user';
        else if (rawRole === 'admin') targetRoute = '/dashboard/admin';
        else if (rawRole === 'driver') targetRoute = '/dashboard/driver';
        else if (res.redirect_to || res.redirect_url) targetRoute = res.redirect_to || res.redirect_url;

        const normalizedRole = rawRole === 'host' ? 'immo' : (rawRole === 'traveler' ? 'user' : rawRole);
        const userName = returnedUser.name || normalizedEmail.split('@')[0];

        login({
          id: returnedUser.id || Date.now(),
          name: userName,
          email: normalizedEmail,
          role: normalizedRole,
          token: token,
        });

        showToast(`Connexion réussie — Bienvenue ${userName} !`);

        if (navigate) {
          setTimeout(() => {
            navigate(targetRoute);
          }, 350);
        }
        return;
      }
    } catch (err) {
      // Si l'API retourne une erreur 401 explicite d'identifiants incorrects
      if (err?.response?.status === 401 || err?.status === 401) {
        showToast(err?.response?.data?.message || err?.message || 'Identifiants incorrects (email ou mot de passe invalide).');
        return;
      }
      console.warn('[Axios Auth Login Fallback to local accounts]', err);
    }

    // Fallback pour comptes démo en mode déconnecté / local
    const demoAccount = Object.values(DEMO_ACCOUNTS).find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );

    let registeredUsers = [];
    try {
      registeredUsers = JSON.parse(localStorage.getItem('tiki_registered_users') || '[]');
    } catch {
      registeredUsers = [];
    }

    const registeredAccount = registeredUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

    const targetAccount = demoAccount || registeredAccount;

    if (!targetAccount) {
      showToast("Cet email n'existe pas. Veuillez vérifier l'adresse ou créer un compte.");
      return;
    }

    const isPasswordValid = targetAccount.passwords
      ? targetAccount.passwords.includes(cleanPassword)
      : targetAccount.password === cleanPassword;

    if (!isPasswordValid) {
      showToast('Mot de passe incorrect pour ce compte.');
      return;
    }

    const userRole = targetAccount.role || (segActive === 1 ? 'immo' : 'user');
    const userName = targetAccount.name || normalizedEmail.split('@')[0];
    let fallbackRoute = '/dashboard/user';
    if (userRole === 'immo' || userRole === 'host') fallbackRoute = '/dashboard/immo';
    else if (userRole === 'auto') fallbackRoute = '/dashboard/auto';
    else if (userRole === 'admin') fallbackRoute = '/dashboard/admin';
    else if (userRole === 'driver') fallbackRoute = '/dashboard/driver';

    login({
      id: targetAccount.id,
      name: userName,
      email: normalizedEmail,
      role: userRole,
    });

    showToast(`Connexion réussie — Bienvenue ${userName} !`);

    if (navigate) {
      setTimeout(() => {
        navigate(fallbackRoute);
      }, 350);
    }
  };

  const handleSocialLogin = (provider) => {
    const defaultName = provider === 'Google' ? 'Karim El Mansouri' : 'Voyageur Tiki';
    const defaultEmail = provider === 'Google' ? 'karim@tiki.ma' : 'user@tiki.ma';
    login({
      name: defaultName,
      email: defaultEmail,
      role: segActive === 1 ? 'host' : 'traveler',
    });
    showToast(`Connexion ${provider} réussie !`);
    if (navigate) {
      setTimeout(() => {
        navigate(segActive === 1 ? '/dashboard/immo' : '/dashboard');
      }, 400);
    }
  };

  const handleQuickDemo = async (roleKey) => {
    const key = (roleKey === 'mmo' || roleKey === 'host') ? 'immo' : roleKey;
    const demo = DEMO_ACCOUNTS[key];
    const roleName = demo?.name || roleKey;

    if (demo?.email) {
      try {
        const res = await authApi.login(demo.email, 'password');
        const validToken = res?.token || res?.data?.token;
        if (validToken) {
          localStorage.setItem('token', validToken);
          localStorage.setItem('auth_token', validToken);
          login({
            ...demo,
            id: res.user?.id || demo.id,
            role: res.user?.role === 'traveler' ? 'user' : (res.user?.role || demo.role),
            token: validToken,
          });
          showToast(`Connexion réussie : ${roleName}`);
          if (navigate) {
            setTimeout(() => {
              navigate(`/dashboard/${roleKey}`);
            }, 250);
          }
          return;
        }
      } catch (err) {
        console.warn('[QuickDemo] API Login fallback', err);
      }
    }

    loginDemo(roleKey);
    showToast(`Connexion réussie : ${roleName}`);
    if (navigate) {
      setTimeout(() => {
        navigate(`/dashboard/${roleKey}`);
      }, 300);
    }
  };

  return (
    <section className="pg on" id="p-reg">
      <div className="au">
        {/* Left column */}
        <div>
          <div className="lw">
            <img src="/logo.webp" alt="tiki.ma" style={{ height: '44px', width: 'auto' }} />
          </div>

          <ul>
            <li>
              <b>4 200+ logements authentiques</b>
              <span>Riads, villas, appartements dans 12 villes du Maroc</span>
            </li>
            <li>
              <b>Première conciergerie auto au Maroc</b>
              <span>350+ véhicules premium, transferts et chauffeurs</span>
            </li>
            <li>
              <b>Paiements sécurisés</b>
              <span>SSL 256-bit, assurance Tiki Guard jusqu’à 500 000 MAD</span>
            </li>
            <li>
              <b>Support 24h/7j</b>
              <span>Équipe en arabe, français et anglais</span>
            </li>
          </ul>

          <p style={{ background: '#ffffff22', borderRadius: '16px', padding: '16px' }}>
            « Grâce à Tiki, j’ai pu louer mon riad et générer 18 000 MAD/mois. »
            <br />
            <small>— Fatima Z., propriétaire à Marrakech ★★★★★</small>
          </p>
        </div>

        {/* Right column: Form */}
        <div className="f">
          <h2 id="rt">{s ? 'Créer un compte' : 'Connexion'}</h2>
          <span style={{ color: 'var(--m)' }} id="rs">
            {s ? 'Rejoignez 80 000+ membres Tiki' : 'Heureux de vous revoir'}
          </span>

          {!hideSeg && (
            <div className="seg">
              <button
                type="button"
                className={segActive === 0 ? 'on' : ''}
                onClick={() => setSegActive(0)}
              >
                Je voyage
              </button>
              <button
                type="button"
                className={segActive === 1 ? 'on' : ''}
                onClick={() => setSegActive(1)}
              >
                Je loue mon bien
              </button>
            </div>
          )}

          <button
            type="button"
            className="sa"
            onClick={() => handleSocialLogin('Google')}
          >
            Continuer avec Google
          </button>
          <button
            type="button"
            className="sa"
            onClick={() => handleSocialLogin('Facebook')}
          >
            Continuer avec Facebook
          </button>

          <div className="dv">ou par email</div>

          <form onSubmit={handleSubmit}>
            <div id="nm" style={{ display: s ? 'block' : 'none' }}>
              <label>Nom complet</label>
              <input
                placeholder="Votre nom complet"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <label>Email</label>
            <input
              type="email"
              placeholder="exemple@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>Mot de passe</label>
            <input
              type="password"
              placeholder="8 caractères minimum"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {s && (
              <label
                style={{
                  display: 'flex',
                  gap: '8px',
                  fontWeight: 400,
                  margin: '14px 0',
                }}
              >
                <input
                  type="checkbox"
                  style={{ accentColor: 'var(--r)' }}
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                />
                J’accepte les CGU et la politique de confidentialité
              </label>
            )}

            <button
              className="bt w"
              id="rb"
              type="submit"
              style={{ marginTop: s ? '0' : '18px' }}
            >
              {s ? 'Créer mon compte' : 'Se connecter'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: '16px', color: 'var(--m)' }}>
            <span id="rl">{s ? 'Déjà un compte ?' : 'Pas encore de compte ?'}</span>{' '}
            <a
              href="#"
              id="rk"
              style={{ color: 'var(--r)', fontWeight: 700 }}
              onClick={toggleMode}
            >
              {s ? 'Se connecter' : 'S’inscrire'}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};
