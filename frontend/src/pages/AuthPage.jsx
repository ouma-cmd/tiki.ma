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
  const targetRole =
    urlRole || (typeof initialRole === "string" ? initialRole : "traveler");
  const defaultSegForMode = targetRole === "host" ? 1 : 0;
  const initialRoleSeg = defaultSegForMode;

  const [mode, setMode] = useState(parsedMode);
  const [identifierStep, setIdentifierStep] = useState(
    () => !urlMode && location.pathname === "/auth",
  );
  const [identifier, setIdentifier] = useState("");
  const [identifierLoading, setIdentifierLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [segActive, setSegActive] = useState(initialRoleSeg);
  const [rentImmo, setRentImmo] = useState(true);
  const [rentAuto, setRentAuto] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [forgotStep, setForgotStep] = useState(null); // null | 'request' | 'reset'
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  // When coming from "Devenir hôte" -> "Connexion", hide the segment selector
  const hideSeg =
    (searchParams.get("hideSeg") === "true" || urlRole === "host") &&
    mode === "login";

  const errorParam = searchParams.get("error");
  const msgParam = searchParams.get("message");

  // Afficher les éventuelles erreurs OAuth retournées dans l'URL
  useEffect(() => {
    if (msgParam || errorParam) {
      showToast(
        msgParam || "Erreur ou annulation lors de la connexion externe.",
      );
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
    setOtpStep(false);
    setOtpCode("");
    setForgotStep(null);
    setIdentifierStep(false);
    setResetOtp("");
    setNewPassword("");
    setConfirmNewPassword("");
    setMode((prev) => {
      const nextMode = prev === "signup" ? "login" : "signup";
      // When switching to signup: default to "Je loue mon bien" (1)
      // When switching to login: default to "Je voyage" (0)
      setSegActive(nextMode === "login" ? 0 : 1);
      return nextMode;
    });
  };

  const handleIdentifierContinue = async (e) => {
    e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId) {
      showToast("Veuillez saisir votre numéro de téléphone ou adresse e-mail.");
      return;
    }

    setIdentifierLoading(true);
    try {
      const res = await authApi.checkIdentifier(cleanId);
      if (res?.type === "phone") {
        setPhone(res.identifier || cleanId);
        if (res?.exists) {
          setEmail(res.identifier || cleanId);
        } else {
          setEmail("");
        }
      } else {
        setEmail(res?.identifier || cleanId.toLowerCase());
      }

      setMode(res?.exists ? "login" : "signup");
      setIdentifierStep(false);
      if (res?.exists) {
        showToast(
          "Compte trouvé ! Saisissez votre mot de passe pour continuer.",
        );
      } else {
        showToast("Nouveau compte — complétez votre inscription.");
      }
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          "Veuillez saisir une adresse e-mail ou un numéro de téléphone valide.",
      );
    } finally {
      setIdentifierLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      showToast("Veuillez saisir votre adresse e-mail.");
      return;
    }

    if (forgotStep === "request") {
      setForgotLoading(true);
      try {
        const res = await authApi.forgotPassword(normalizedEmail);
        setForgotStep("reset");
        showToast(
          res?.message ||
            `Si un compte existe avec ${normalizedEmail}, un code a été envoyé.`,
        );
      } catch (err) {
        showToast(
          err?.response?.data?.message ||
            "Impossible d'envoyer le code de réinitialisation.",
        );
      } finally {
        setForgotLoading(false);
      }
      return;
    }

    if (!/^\d{6}$/.test(resetOtp.trim())) {
      showToast("Veuillez saisir le code à 6 chiffres reçu par e-mail.");
      return;
    }
    if (newPassword.length < 8) {
      showToast(
        "Le nouveau mot de passe doit comporter au moins 8 caractères.",
      );
      return;
    }
    if (newPassword.trim() !== confirmNewPassword.trim()) {
      showToast("Les mots de passe ne sont pas identiques.");
      return;
    }

    setForgotLoading(true);
    try {
      const res = await authApi.resetPassword({
        email: normalizedEmail,
        otp_code: resetOtp.trim(),
        password: newPassword.trim(),
        password_confirmation: confirmNewPassword.trim(),
      });
      showToast(res?.message || "Mot de passe réinitialisé avec succès !");
      setForgotStep(null);
      setResetOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPassword("");
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          "Code invalide ou expiré. Veuillez réessayer.",
      );
    } finally {
      setForgotLoading(false);
    }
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
    // 1. Mode Inscription (Signup) : 100% MySQL + Confirmation MDP + OTP Email
    // ==========================================
    if (s) {
      if (!fullName.trim()) {
        showToast("Veuillez renseigner votre nom complet");
        return;
      }
      if (cleanPassword !== confirmPassword.trim()) {
        showToast("Les mots de passe ne correspondent pas");
        return;
      }
      if (!acceptTerms) {
        showToast("Veuillez accepter les CGU");
        return;
      }
      if (segActive === 1 && !rentImmo && !rentAuto) {
        showToast(
          "Veuillez sélectionner au moins une activité (Bien immobilier ou Auto)",
        );
        return;
      }

      const resolvedRole =
        segActive === 0
          ? "voyageur"
          : rentImmo && rentAuto
            ? "mixte"
            : rentAuto
              ? "auto"
              : "immo";
      const resolvedRoles =
        segActive === 0
          ? ["traveler"]
          : [...(rentImmo ? ["host"] : []), ...(rentAuto ? ["auto"] : [])];

      // Étape 1 : Envoi du code OTP par e-mail avant création du compte
      if (!otpStep) {
        setOtpLoading(true);
        try {
          const otpRes = await authApi.sendOtp(normalizedEmail);
          setOtpStep(true);
          showToast(
            otpRes?.message ||
              `Code de vérification envoyé à ${normalizedEmail}`,
          );
        } catch (err) {
          const errorMsg =
            err?.response?.data?.message ||
            err?.message ||
            "Impossible d'envoyer le code de vérification.";
          showToast(errorMsg);
        } finally {
          setOtpLoading(false);
        }
        return;
      }

      if (!/^\d{6}$/.test(otpCode.trim())) {
        showToast("Veuillez saisir le code de vérification à 6 chiffres");
        return;
      }

      setOtpLoading(true);
      try {
        const apiResponse = await authApi.register({
          fullName: fullName.trim(),
          name: fullName.trim(),
          email: normalizedEmail,
          phone: phone.trim() || undefined,
          password: cleanPassword,
          password_confirmation: confirmPassword.trim(),
          role: resolvedRole,
          roles: resolvedRoles,
          otp_code: otpCode.trim(),
        });

        const createdUser = apiResponse?.user || apiResponse?.data?.user;
        const createdToken = apiResponse?.token || apiResponse?.data?.token;

        if (!createdUser || !createdUser.id) {
          showToast(
            "Erreur : impossible de créer ce compte dans la base de données.",
          );
          return;
        }

        const rawRole = (createdUser.role || resolvedRole).toLowerCase();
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
          roles: createdUser.roles || resolvedRoles,
          token: createdToken,
        });

        showToast("Compte vérifié et créé avec succès — bienvenue chez Tiki !");

        let targetRoute = "/dashboard/client";
        if (normalizedRole === "mixte") targetRoute = "/dashboard/mixte";
        else if (normalizedRole === "host" || normalizedRole === "immo")
          targetRoute = "/dashboard/host-immo";
        else if (normalizedRole === "auto")
          targetRoute = "/dashboard/host-auto";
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
          "Erreur lors de l’inscription : vérifiez le code OTP ou l'adresse e-mail.";
        showToast(errorMsg);
      } finally {
        setOtpLoading(false);
      }
      return;
    }

    // ==========================================
    // 2. Mode Connexion (Login) : 100% MySQL (Stricte)
    // ==========================================
    const roleSelected = segActive === 1 ? "immo" : "voyageur";
    try {
      const res = await authApi.login(
        normalizedEmail,
        cleanPassword,
        roleSelected,
      );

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
        if (rawRole === "host" || rawRole === "immo")
          targetRoute = "/dashboard/host-immo";
        else if (rawRole === "auto") targetRoute = "/dashboard/partner-auto";
        else if (rawRole === "traveler" || rawRole === "user")
          targetRoute = "/dashboard/client";
        else if (rawRole === "admin") targetRoute = "/dashboard/admin";
        else if (
          rawRole === "mixte" ||
          rawRole === "mixed" ||
          rawRole === "profile"
        )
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
    const roleLabel =
      selectedRole === "immo" ? "Je loue mon bien" : "Je voyage";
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
          <div style={{ marginBottom: "10px" }}>
            <BrandLogo size="sm" />
          </div>
          <h2 id="rt">
            {identifierStep
              ? "Bienvenue sur tiki.ma"
              : s
                ? "Créer un compte"
                : "Connexion"}
          </h2>
          <span style={{ color: "var(--m)" }} id="rs">
            {identifierStep
              ? "Connectez-vous ou créez votre compte en quelques secondes"
              : s
                ? "Rejoignez 80 000+ membres Tiki"
                : "Heureux de vous revoir"}
          </span>

          {(msgParam || errorParam) && (
            <div
              role="alert"
              style={{
                marginTop: "12px",
                padding: "10px 14px",
                borderRadius: "10px",
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: "0.84rem",
                fontWeight: 600,
                lineHeight: 1.45,
              }}
            >
              {msgParam || "Erreur ou annulation lors de la connexion externe."}
            </div>
          )}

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
                Je loue ...
              </button>
            </div>
          )}

          {s && segActive === 1 && !otpStep && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                marginBottom: "14px",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: rentImmo
                    ? "1.5px solid #0A6BFF"
                    : "1px solid #cbd5e1",
                  background: rentImmo ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={rentImmo}
                  onChange={(e) => setRentImmo(e.target.checked)}
                  style={{ accentColor: "#0A6BFF" }}
                />
                <span>Bien immobilier</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: rentAuto
                    ? "1.5px solid #0A6BFF"
                    : "1px solid #cbd5e1",
                  background: rentAuto ? "#eff6ff" : "#ffffff",
                  cursor: "pointer",
                  fontSize: "0.84rem",
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                <input
                  type="checkbox"
                  checked={rentAuto}
                  onChange={(e) => setRentAuto(e.target.checked)}
                  style={{ accentColor: "#0A6BFF" }}
                />
                <span>Auto</span>
              </label>
            </div>
          )}

          {s && segActive === 1 && rentImmo && rentAuto && !otpStep && (
            <div
              style={{
                fontSize: "0.78rem",
                color: "#059669",
                fontWeight: 700,
                marginBottom: "10px",
              }}
            >
              ✓ Profil mixte sélectionné (Immobilier + Automobile)
            </div>
          )}

          {!otpStep && !forgotStep && (
            <>
              <GoogleButton
                role={
                  segActive === 0
                    ? "voyageur"
                    : rentImmo && rentAuto
                      ? "mixte"
                      : rentAuto
                        ? "auto"
                        : "immo"
                }
                onBeforeRedirect={() =>
                  showToast(
                    `Redirection vers Google (${segActive === 1 ? "Je loue" : "Je voyage"})...`,
                  )
                }
              />

              <div className="dv">ou par email</div>
            </>
          )}

          <form
            onSubmit={
              identifierStep
                ? handleIdentifierContinue
                : forgotStep
                  ? handleForgotSubmit
                  : handleSubmit
            }
          >
            {identifierStep ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginTop: "8px",
                }}
              >
                <label>Téléphone ou adresse e-mail</label>
                <input
                  type="text"
                  placeholder="Ex: +212 6 12 34 56 78 ou vous@exemple.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
                <button
                  className="bt w"
                  type="submit"
                  disabled={identifierLoading}
                >
                  {identifierLoading ? "Vérification..." : "Continuer"}
                </button>
              </div>
            ) : forgotStep ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginTop: "8px",
                }}
              >
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    fontSize: "0.84rem",
                    color: "#1e3a8a",
                    lineHeight: 1.5,
                  }}
                >
                  {forgotStep === "request" ? (
                    "Saisissez votre adresse e-mail pour recevoir un code de réinitialisation à 6 chiffres (valable 10 minutes)."
                  ) : (
                    <>
                      Un code à 6 chiffres a été envoyé à{" "}
                      <strong>{email.trim().toLowerCase()}</strong> si un compte
                      y est associé.
                    </>
                  )}
                </div>

                <label>Email</label>
                <input
                  type="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={forgotStep === "reset"}
                  required
                />

                {forgotStep === "reset" && (
                  <>
                    <label>Code de réinitialisation (OTP) *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Ex: 123456"
                      value={resetOtp}
                      onChange={(e) =>
                        setResetOtp(
                          e.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      style={{
                        textAlign: "center",
                        fontSize: "1.2rem",
                        fontWeight: 800,
                        letterSpacing: "0.25em",
                      }}
                      required
                    />

                    <label>Nouveau mot de passe *</label>
                    <input
                      type="password"
                      placeholder="8 caractères minimum"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />

                    <label>Confirmer le nouveau mot de passe *</label>
                    <input
                      type="password"
                      placeholder="Retapez le nouveau mot de passe"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                    />
                    {confirmNewPassword &&
                      newPassword !== confirmNewPassword && (
                        <div
                          style={{
                            color: "#dc2626",
                            fontSize: "0.78rem",
                            fontWeight: 600,
                          }}
                        >
                          Les mots de passe ne sont pas identiques.
                        </div>
                      )}
                  </>
                )}

                <button className="bt w" type="submit" disabled={forgotLoading}>
                  {forgotLoading
                    ? "Traitement..."
                    : forgotStep === "request"
                      ? "Envoyer le code"
                      : "Réinitialiser le mot de passe"}
                </button>

                {forgotStep === "reset" && (
                  <button
                    type="button"
                    disabled={forgotLoading}
                    onClick={async () => {
                      setForgotLoading(true);
                      try {
                        const r = await authApi.forgotPassword(
                          email.trim().toLowerCase(),
                        );
                        showToast(r?.message || "Nouveau code envoyé !");
                      } catch (err) {
                        showToast(
                          err?.response?.data?.message ||
                            "Impossible de renvoyer le code.",
                        );
                      } finally {
                        setForgotLoading(false);
                      }
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--r)",
                      fontWeight: 700,
                      cursor: "pointer",
                      fontSize: "0.82rem",
                    }}
                  >
                    Renvoyer le code
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setForgotStep(null);
                    setResetOtp("");
                    setNewPassword("");
                    setConfirmNewPassword("");
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#64748b",
                    fontWeight: 600,
                    cursor: "pointer",
                    fontSize: "0.8rem",
                  }}
                >
                  ← Retour à la connexion
                </button>
              </div>
            ) : s && otpStep ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginTop: "8px",
                }}
              >
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    fontSize: "0.84rem",
                    color: "#0f172a",
                  }}
                >
                  Un code de vérification à 6 chiffres a été envoyé à{" "}
                  <strong>{email.trim().toLowerCase()}</strong> (valable 10
                  minutes).
                </div>

                <label>Code de vérification (OTP) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Ex: 123456"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  style={{
                    textAlign: "center",
                    letterSpacing: "6px",
                    fontWeight: 800,
                    fontSize: "1.1rem",
                  }}
                  required
                />

                <button
                  className="bt w"
                  id="rb"
                  type="submit"
                  disabled={otpLoading}
                >
                  {otpLoading
                    ? "Vérification en cours..."
                    : "Vérifier et créer mon compte"}
                </button>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.8rem",
                  }}
                >
                  <button
                    type="button"
                    onClick={async () => {
                      setOtpLoading(true);
                      try {
                        const r = await authApi.sendOtp(
                          email.trim().toLowerCase(),
                        );
                        showToast(r?.message || "Nouveau code OTP envoyé !");
                      } catch (err) {
                        showToast(
                          err?.response?.data?.message ||
                            "Erreur lors du renvoi",
                        );
                      } finally {
                        setOtpLoading(false);
                      }
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#2563eb",
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Renvoyer le code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtpCode("");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      color: "#64748b",
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Modifier mes informations
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div id="nm" style={{ display: s ? "block" : "none" }}>
                  <label>Nom complet</label>
                  <input
                    placeholder="Votre nom complet"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <label>{s ? "Email" : "Téléphone ou e-mail"}</label>
                <input
                  type={s ? "email" : "text"}
                  autoComplete={s ? "email" : "username"}
                  placeholder={
                    s ? "exemple@email.com" : "+212 6... ou exemple@email.com"
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                {s && (
                  <>
                    <label>Téléphone (optionnel)</label>
                    <input
                      type="tel"
                      placeholder="+212 6 12 34 56 78"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </>
                )}

                <label>Mot de passe</label>
                <input
                  type="password"
                  autoComplete={s ? "new-password" : "current-password"}
                  placeholder="8 caractères minimum"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                {!s && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      marginTop: "6px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep("request");
                        setResetOtp("");
                        setNewPassword("");
                        setConfirmNewPassword("");
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        padding: 0,
                        color: "var(--r)",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                )}

                {s && (
                  <>
                    <label>Confirmer le mot de passe</label>
                    <input
                      type="password"
                      placeholder="Retapez votre mot de passe"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                    {confirmPassword && password !== confirmPassword && (
                      <div
                        style={{
                          color: "#dc2626",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          marginTop: "4px",
                        }}
                      >
                        Les mots de passe ne sont pas identiques.
                      </div>
                    )}
                  </>
                )}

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
                  disabled={otpLoading}
                  style={{ marginTop: s ? "0" : "18px" }}
                >
                  {otpLoading
                    ? "Envoi du code..."
                    : s
                      ? "Créer mon compte"
                      : "Se connecter"}
                </button>
              </>
            )}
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
