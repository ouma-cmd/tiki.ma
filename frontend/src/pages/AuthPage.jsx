import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useAuth, useToast, DEMO_ACCOUNTS } from "../store";
import { authApi, getSocialAuthRedirectUrl } from "../services";
import { BrandLogo } from "../components/BrandLogo";
import { GoogleButton } from "../components/GoogleButton";

export const AuthPage = ({
  initialMode = "signup",
  initialRole = "traveler",
  navigate: propNavigate,
}) => {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { login, register, loginDemo, user, isAuthenticated, logout } =
    useAuth();

  const urlMode = searchParams.get("mode");
  const urlRole = searchParams.get("role");

  const parsedMode =
    urlMode ||
    (typeof initialMode === "object" ? initialMode.mode : initialMode) ||
    "signup";
  // "Créer un compte" / signup -> 0 (Je voyage / traveler) par défaut, 1 uniquement si urlRole === "host"
  const targetRole = urlRole || (typeof initialRole === "string" ? initialRole : "traveler");
  const defaultSegForMode = targetRole === "host" ? 1 : 0;
  const initialRoleSeg = defaultSegForMode;

  const [mode, setMode] = useState(parsedMode);
  const [segActive, setSegActive] = useState(initialRoleSeg);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);

  // When coming from "Devenir hôte" -> "Connexion", hide the segment selector
  const hideSeg =
    (searchParams.get("hideSeg") === "true" || urlRole === "host") &&
    mode === "login";

  const errorParam = searchParams.get("error");
  const msgParam = searchParams.get("message");

  // Afficher les éventuelles erreurs OAuth retournées dans l'URL
  useEffect(() => {
    if (msgParam || errorParam) {
      showToast(msgParam || "Erreur ou annulation lors de la connexion externe.");
    }
  }, [errorParam, msgParam, showToast]);

  // Sync mode and role ONLY when URL or route props change
  useEffect(() => {
    const currentMode =
      urlMode ||
      (typeof initialMode === "object" ? initialMode.mode : initialMode) ||
      "signup";
    setMode(currentMode);
    if (urlRole) {
      setSegActive(urlRole === "host" ? 1 : 0);
    } else if (initialRole) {
      setSegActive(initialRole === "host" ? 1 : 0);
    } else {
      setSegActive(0);
    }
  }, [urlMode, urlRole, initialMode, initialRole]);

  const s = mode === "signup";

  const toggleMode = (e) => {
    e.preventDefault();
    setMode((prev) => {
      const nextMode = prev === "signup" ? "login" : "signup";
      // When switching to signup: default to "Je loue mon bien" (1)
      // When switching to login: default to "Je voyage" (0)
      setSegActive(nextMode === "login" ? 0 : 1);
      return nextMode;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      showToast("Veuillez compléter les champs signalés");
      return;
    }

    if (password.length < 8) {
      showToast("Le mot de passe doit comporter au moins 8 caractères");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const normalizedEmail =
      cleanEmail === "mmo@tiki.ma" ? "immo@tiki.ma" : cleanEmail;
    const cleanPassword = password.trim();

    // ==========================================
    // 1. Mode Inscription (Signup) : 100% MySQL
    // ==========================================
    if (s) {
      if (!fullName.trim()) {
        showToast("Veuillez renseigner votre nom complet");
        return;
      }
      if (!acceptTerms) {
        showToast("Veuillez accepter les CGU");
        return;
      }

      const roleSelected = segActive === 1 ? "immo" : "voyageur";

      try {
        const apiResponse = await authApi.register({
          fullName: fullName.trim(),
          name: fullName.trim(),
          email: normalizedEmail,
          password: cleanPassword,
          role: roleSelected,
        });

        const createdUser = apiResponse?.user || apiResponse?.data?.user;
        const createdToken = apiResponse?.token || apiResponse?.data?.token;

        if (!createdUser || !createdUser.id) {
          showToast(
            "Erreur : impossible de créer ce compte dans la base de données.",
          );
          return;
        }

        const rawRole = (createdUser.role || roleSelected).toLowerCase();
        const normalizedRole =
          rawRole === "host" || rawRole === "immo"
            ? "host"
            : rawRole === "traveler" || rawRole === "user"
              ? "traveler"
              : rawRole;

        login({
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: normalizedRole,
          token: createdToken,
        });

        showToast("Compte créé avec succès dans MySQL — bienvenue chez Tiki !");

        let targetRoute = "/dashboard/client";
        if (normalizedRole === "host" || normalizedRole === "immo") targetRoute = "/dashboard/host-immo";
        else if (normalizedRole === "auto") targetRoute = "/dashboard/partner-auto";
        else if (normalizedRole === "admin") targetRoute = "/dashboard/admin";

        const destination = location.state?.from || targetRoute;
        setTimeout(() => {
          navigate(destination, {
            replace: true,
            state: location.state?.bookingState,
          });
        }, 300);
      } catch (err) {
        const errorMsg =
          err?.response?.data?.message ||
          err?.message ||
          "Erreur lors de l’inscription : cet email est peut-être déjà utilisé.";
        showToast(errorMsg);
      }
      return;
    }

    // ==========================================
    // 2. Mode Connexion (Login) : 100% MySQL (Stricte)
    // ==========================================
    const roleSelected = segActive === 1 ? "immo" : "voyageur";
    try {
      const res = await authApi.login(normalizedEmail, cleanPassword, roleSelected);

      if (res && (res.token || res.user || res.success)) {
        const token = res.token || res.data?.token;
        const returnedUser = res.user || res.data?.user;

        if (!returnedUser || !returnedUser.id) {
          showToast("Erreur : compte non reconnu dans la base MySQL.");
          return;
        }

        const rawRole = (
          returnedUser.role || (segActive === 1 ? "host" : "traveler")
        ).toLowerCase();

        // Redirection instantanée selon le rôle réel stocké en base
        let targetRoute = "/dashboard/client";
        if (rawRole === "host" || rawRole === "immo") targetRoute = "/dashboard/host-immo";
        else if (rawRole === "auto") targetRoute = "/dashboard/partner-auto";
        else if (rawRole === "traveler" || rawRole === "user")
          targetRoute = "/dashboard/client";
        else if (rawRole === "admin") targetRoute = "/dashboard/admin";
        else if (rawRole === "mixte" || rawRole === "mixed" || rawRole === "profile")
          targetRoute = "/dashboard/mixte";
        else if (res.redirect_to || res.redirect_url)
          targetRoute = res.redirect_to || res.redirect_url;

        const normalizedRole =
          rawRole === "host" || rawRole === "immo"
            ? "host"
            : rawRole === "traveler" || rawRole === "user"
              ? "traveler"
              : rawRole;
        const userName = returnedUser.name || normalizedEmail.split("@")[0];

        login({
          id: returnedUser.id,
          name: userName,
          email: returnedUser.email || normalizedEmail,
          role: normalizedRole,
          token: token,
        });

        showToast(`Connexion réussie — Bienvenue ${userName} !`);

        const destination = location.state?.from || targetRoute;
        if (navigate) {
          navigate(destination, {
            replace: true,
            state: location.state?.bookingState,
          });
        }
        return;
      }
    } catch (err) {
      // Rejet strict : aucun compte non présent dans MySQL ne peut se connecter
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Identifiants incorrects : ce compte n'existe pas dans la base de données.";
      showToast(errorMsg);
      return;
    }
  };

  const handleSocialLogin = async (provider) => {
    // Rôle choisi à l'écran : 0 = "Je voyage" -> "voyageur", 1 = "Je loue mon bien" -> "immo"
    const selectedRole = segActive === 1 ? "immo" : "voyageur";
    const roleLabel = selectedRole === "immo" ? "Je loue mon bien" : "Je voyage";
    const providerKey = String(provider).toLowerCase();

    showToast(`Connexion via ${provider} (${roleLabel})...`);

    try {
      const redirectUrl = getSocialAuthRedirectUrl(providerKey, selectedRole);
      // Redirection transparente vers le backend Laravel Socialite
      window.location.href = redirectUrl;
    } catch (err) {
      console.error("[OAuth] Erreur redirection:", err);
      showToast(`Impossible d'initialiser la connexion avec ${provider}.`);
    }
  };

  const handleQuickDemo = async (roleKey) => {
    // Identifiants réels existants dans la table `users` de MySQL
    const realDemoCredentials = {
      user: {
        email: "user@tiki.ma",
        pass: "12345678",
        route: "/traveler",
        label: "Sara Mansouri (Voyageur)",
      },
      traveler: {
        email: "user@tiki.ma",
        pass: "12345678",
        route: "/traveler",
        label: "Sara Mansouri (Voyageur)",
      },
      immo: {
        email: "immo@tiki.ma",
        pass: "12345678",
        route: "/immo",
        label: "Youssef Benkirane (Hôte Immo)",
      },
      host: {
        email: "immo@tiki.ma",
        pass: "12345678",
        route: "/immo",
        label: "Youssef Benkirane (Hôte Immo)",
      },
      auto: {
        email: "auto@tiki.ma",
        pass: "12345678",
        route: "/auto",
        label: "Prestige Auto Maroc (Flotte)",
      },
      admin: {
        email: "admin@tiki.ma",
        pass: "12345678",
        route: "/admin",
        label: "Super Administrateur",
      },
      mixte: {
        email: "mixte@tiki.ma",
        pass: "12345678",
        route: "/dashboard/mixte",
        label: "Karim El Mansouri (Profil Mixte 3-en-1)",
      },
      profile: {
        email: "mixte@tiki.ma",
        pass: "12345678",
        route: "/dashboard/mixte",
        label: "Karim El Mansouri (Profil Mixte 3-en-1)",
      },
    };

    const targetCred = realDemoCredentials[roleKey] || realDemoCredentials.user;

    try {
      const res = await authApi.login(targetCred.email, targetCred.pass);
      const validToken = res?.token || res?.data?.token;
      const dbUser = res?.user || res?.data?.user;

      if (validToken && dbUser) {
        login({
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role:
            dbUser.role === "host"
              ? "host"
              : dbUser.role === "traveler"
                ? "traveler"
                : dbUser.role,
          token: validToken,
        });

        showToast(`Connexion MySQL réussie : ${targetCred.label}`);
        const destination = location.state?.from || targetCred.route;
        if (navigate) {
          navigate(destination, {
            replace: true,
            state: location.state?.bookingState,
          });
        }
      }
    } catch (err) {
      showToast(err?.message || "Erreur lors de la connexion au compte MySQL.");
    }
  };

  return (
    <section className="pg on" id="p-reg">
      <div className="au">
        {/* Left column */}
        <div>
          <div className="lw">
            <BrandLogo variant="light" showTagline size="md" />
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

          <p
            style={{
              background: "#ffffff22",
              borderRadius: "16px",
              padding: "16px",
            }}
          >
            « Grâce à Tiki, j’ai pu louer mon riad et générer 18 000 MAD/mois. »
            <br />
            <small>— Fatima Z., propriétaire à Marrakech ★★★★★</small>
          </p>
        </div>

        {/* Right column: Form */}
        <div className="f">
          <h2 id="rt">{s ? "Créer un compte" : "Connexion"}</h2>
          <span style={{ color: "var(--m)" }} id="rs">
            {s ? "Rejoignez 80 000+ membres Tiki" : "Heureux de vous revoir"}
          </span>

          {!hideSeg && (
            <div className="seg">
              <button
                type="button"
                className={segActive === 0 ? "on" : ""}
                onClick={() => setSegActive(0)}
              >
                Je voyage
              </button>
              <button
                type="button"
                className={segActive === 1 ? "on" : ""}
                onClick={() => setSegActive(1)}
              >
                Je loue mon bien
              </button>
            </div>
          )}

          <GoogleButton
            role={segActive === 1 ? "immo" : "voyageur"}
            onBeforeRedirect={() =>
              showToast(
                `Redirection vers Google (${segActive === 1 ? "Je loue mon bien" : "Je voyage"})...`,
              )
            }
          />
          <button
            type="button"
            className="sa"
            onClick={() => handleSocialLogin("Facebook")}
          >
            Continuer avec Facebook
          </button>

          <div className="dv">ou par email</div>

          <form onSubmit={handleSubmit}>
            <div id="nm" style={{ display: s ? "block" : "none" }}>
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
                  display: "flex",
                  gap: "8px",
                  fontWeight: 400,
                  margin: "14px 0",
                }}
              >
                <input
                  type="checkbox"
                  style={{ accentColor: "var(--r)" }}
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
              style={{ marginTop: s ? "0" : "18px" }}
            >
              {s ? "Créer mon compte" : "Se connecter"}
            </button>
          </form>

          <p
            style={{
              textAlign: "center",
              marginTop: "16px",
              color: "var(--m)",
            }}
          >
            <span id="rl">
              {s ? "Déjà un compte ?" : "Pas encore de compte ?"}
            </span>{" "}
            <a
              href="#"
              id="rk"
              style={{ color: "var(--r)", fontWeight: 700 }}
              onClick={toggleMode}
            >
              {s ? "Se connecter" : "S’inscrire"}
            </a>
          </p>
        </div>
      </div>
    </section>
  );
};
