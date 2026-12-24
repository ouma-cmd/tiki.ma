import React, { useState, useEffect } from 'react';
import { CITY_LISTINGS_COUNT } from '../data/constants';
import { propertiesApi } from '../services';
import apiClient from '../services/api';
import { Icon } from '../components/Icons';
import { useToast } from '../store';

export const ContactPage = () => {
  const { showToast } = useToast();
  const [selectedCityIndex, setSelectedCityIndex] = useState(0);
  const [cityCounts, setCityCounts] = useState(CITY_LISTINGS_COUNT);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState(null);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const faqItems = [
    {
      q: 'Formule Voyageur — Comment réserver un logement ou un véhicule ?',
      a: 'Recherchez par destination et dates, enregistrez vos offres favorites dans vos Dossiers séjour, puis finalisez votre réservation avec paiement sécurisé CMI et contrat/bon de séjour disponible immédiatement dans votre espace.',
    },
    {
      q: 'Formule Hôte Immobilier — Comment publier un bien (riad, villa, appartement) ?',
      a: 'Cliquez sur « Devenir Loueur », choisissez le profil Immobilier, puis déposez votre annonce avec photos et tarifs. Chaque annonce est vérifiée par notre équipe de modération avant sa mise en ligne.',
    },
    {
      q: 'Formule Loueur Auto — Quelles sont les conditions pour louer des véhicules ?',
      a: 'Ajoutez votre flotte avec immatriculation marocaine normalisée, tarifs/jour et caution CMI Tiki Guard. Après validation admin, vos véhicules apparaissent dans les recherches par agence et aéroport.',
    },
    {
      q: 'Formule Profil Mixte (Immobilier + Auto) — Puis-je gérer les deux sur un seul compte ?',
      a: 'Oui. Le Profil Mixte regroupe sur un seul tableau de bord 360° vos revenus immobiliers, votre flotte automobile et vos séjours voyageur, avec des comptes et statistiques strictement isolés sur votre identifiant.',
    },
  ];

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'Question sur une réservation',
    message: '',
  });

  useEffect(() => {
    propertiesApi.getCitiesCount().then((res) => {
      if (res && typeof res === 'object') {
        setCityCounts((prev) => ({ ...prev, ...res }));
      }
    }).catch(() => {});
  }, []);

  const cityKeys = Object.keys(CITY_LISTINGS_COUNT).slice(0, 6);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      showToast('Veuillez compléter tous les champs obligatoires.', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await apiClient.post('/contact', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        subject: formData.subject,
        message: formData.message.trim(),
      });

      const successMsg = res?.message || 'Votre message a bien été transmis à l\'équipe Tiki Maroc. Réponse sous 24h.';
      showToast(successMsg, 'success');
      setIsSubmitted(true);
      setSubmittedInfo({
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        id: res?.id || res?.contact?.id || Date.now(),
      });

      setFormData({
        name: '',
        email: '',
        subject: 'Question sur une réservation',
        message: '',
      });
    } catch (err) {
      console.error('Erreur envoi contact:', err);
      const errMsg = err?.response?.data?.message || err?.message || 'Erreur lors de l\'envoi';
      showToast(`Échec de transmission : ${errMsg}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="pg on" id="p-contact">
      <div className="ct">
        {/* Contact info */}
        <div>
          <h1>Comment pouvons-nous vous aider ?</h1>
          <p style={{ color: 'var(--m)', margin: '12px 0 20px', fontSize: '16px' }}>
            Notre équipe basée au Maroc répond en arabe, français et anglais —
            généralement en moins d’une heure.
          </p>

          <div className="cm">
            <i>
              <Icon name="phone" />
            </i>
            <div>
              <small>Téléphone standard</small>
              <br />
              <a href="tel:+212522000000" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 700 }}>
                +212 5 22 00 00 00
              </a>
            </div>
          </div>

          <div className="cm">
            <i>
              <Icon name="chat" />
            </i>
            <div>
              <small>WhatsApp Support</small>
              <br />
              <a href="https://wa.me/212600000000" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 700 }}>
                +212 6 00 00 00 00
              </a>
            </div>
          </div>

          <div className="cm">
            <i>
              <Icon name="mail" />
            </i>
            <div>
              <small>Email officiel</small>
              <br />
              <a href="mailto:contact@tiki.ma" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 700 }}>
                contact@tiki.ma
              </a>
            </div>
          </div>

          <div className="cm">
            <i>
              <Icon name="pin" />
            </i>
            <div>
              <small>Siège social</small>
              <br />
              <b>Twin Center, Tour Ouest — Casablanca</b>
            </div>
          </div>

          <div className="cities" id="cities" style={{ marginTop: '24px' }}>
            {cityKeys.map((c, i) => (
              <button
                key={c}
                type="button"
                className={selectedCityIndex === i ? 'on' : ''}
                onClick={() => setSelectedCityIndex(i)}
              >
                {c}
                <small>{cityCounts[c] ?? 0} annonce{(cityCounts[c] || 0) > 1 ? 's' : ''}</small>
              </button>
            ))}
          </div>
        </div>

        {/* Contact form */}
        <div className="f">
          <h2>Envoyez-nous un message</h2>
          <span style={{ color: 'var(--m)' }}>
            Réponse garantie sous 24h ouvrées — enregistrement sécurisé en base de données.
          </span>

          {isSubmitted ? (
            <div
              style={{
                marginTop: '20px',
                padding: '24px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: '16px',
                color: '#065f46',
                animation: 'fadeIn 0.25s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <span style={{ fontSize: '1.4rem' }}>✓</span>
                <strong style={{ fontSize: '1.1rem' }}>Message transmis avec succès !</strong>
              </div>
              <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', lineHeight: 1.5 }}>
                Merci {submittedInfo?.name || ''}, votre demande #{submittedInfo?.id} concernant « {submittedInfo?.subject} » a bien été enregistrée dans notre système central. Un conseiller Tiki vous répondra à l'adresse <strong>{submittedInfo?.email}</strong> dans les plus brefs délais.
              </p>
              <button
                type="button"
                className="bt outline"
                onClick={() => setIsSubmitted(false)}
                style={{
                  background: '#ffffff',
                  border: '1px solid #059669',
                  color: '#059669',
                  padding: '8px 18px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
              >
                Envoyer un autre message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ marginTop: '16px' }}>
              <div className="two">
                <div>
                  <label>Prénom et nom</label>
                  <input
                    placeholder="Votre nom complet"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Email de contact</label>
                  <input
                    type="email"
                    placeholder="nom@exemple.ma"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <label>Sujet de votre demande</label>
              <select
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              >
                <option value="Question sur une réservation">Question sur une réservation</option>
                <option value="Louer mon bien (Espace Hôte)">Louer mon bien (Espace Hôte)</option>
                <option value="Louer un véhicule ou flotte">Louer un véhicule ou flotte</option>
                <option value="Question Séquestre & Paiement CMI">Question Séquestre & Paiement CMI</option>
                <option value="Devenir partenaire conciergerie">Devenir partenaire conciergerie</option>
                <option value="Autre demande">Autre demande</option>
              </select>

              <label>Votre message</label>
              <textarea
                rows="5"
                placeholder="Décrivez précisément votre demande, dates, références de réservation ou question..."
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                required
              ></textarea>

              <button
                className="bt w"
                style={{ marginTop: '16px', opacity: isSubmitting ? 0.7 : 1, cursor: isSubmitting ? 'wait' : 'pointer' }}
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Envoi en cours...' : 'Envoyer le message'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Centre d'aide & FAQ des formules Tiki */}
      <div id="faq" style={{ maxWidth: '1040px', margin: '40px auto 0', padding: '0 4px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
          <Icon name="faq" size={22} />
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#0f172a' }}>
            Centre d’aide &amp; FAQ des formules Tiki.ma
          </h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {faqItems.map((item, idx) => {
            const isOpenFaq = openFaqIdx === idx;
            return (
              <div
                key={idx}
                style={{
                  background: '#ffffff',
                  border: isOpenFaq ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                  borderRadius: '14px',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpenFaq ? -1 : idx)}
                  style={{
                    width: '100%',
                    padding: '15px 18px',
                    background: isOpenFaq ? '#eff6ff' : '#ffffff',
                    border: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    color: '#0f172a',
                  }}
                >
                  <span>{item.q}</span>
                  <span style={{ fontSize: '1.1rem', color: '#1451f1' }}>{isOpenFaq ? '−' : '+'}</span>
                </button>
                {isOpenFaq && (
                  <div style={{ padding: '12px 18px 16px', fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ContactPage;
