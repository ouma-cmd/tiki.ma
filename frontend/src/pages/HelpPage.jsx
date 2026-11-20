import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';

const FAQ_DATA = [
  {
    id: 'voyageur-1',
    category: 'voyageur',
    categoryLabel: 'Voyageurs',
    question: 'Comment fonctionne la réservation et le paiement sur Tiki.ma ?',
    answer: 'Toutes les réservations sur Tiki.ma sont sécurisées par notre système de séquestre bancaire CMI (Centre Monétique Interbancaire). Lorsque vous réservez un logement ou un véhicule, votre règlement est conservé en compte séquestre sécurisé. Les fonds ne sont libérés auprès de l\'hôte ou du loueur qu\'après votre arrivée et validation de la conformité du bien.',
  },
  {
    id: 'voyageur-2',
    category: 'voyageur',
    categoryLabel: 'Voyageurs',
    question: 'Comment fonctionne la caution pour la location de véhicule ?',
    answer: 'La caution pour les véhicules s\'effectue sous forme d\'une pré-autorisation par carte bancaire marocaine ou internationale via le terminal CMI. Aucun montant n\'est débité de votre compte si le véhicule est restitué dans l\'état d\'origine constaté lors de l\'état des lieux digital contradictoire.',
  },
  {
    id: 'voyageur-3',
    category: 'voyageur',
    categoryLabel: 'Voyageurs',
    question: 'Quelle est la politique d\'annulation applicable ?',
    answer: 'Les annulations effectuées plus de 48 heures avant le début de la réservation donnent droit à un remboursement intégral sans pénalité. En cas d\'annulation tardive (moins de 48h) ou d\'imprévu majeur, l\'arbitrage Tiki Guard intervient pour trouver un accord équitable ou reloger le voyageur dans un bien équivalent.',
  },
  {
    id: 'immo-1',
    category: 'immo',
    categoryLabel: 'Hôtes Immobiliers',
    question: 'Quel est le taux de commission prélevé par Tiki.ma pour les logements ?',
    answer: 'Conformément au Cahier des Charges Officiel Tiki Maroc, la commission de la plateforme est fixée à 8,0% fixe sur le montant brut de la réservation. Aucun frais d\'inscription, d\'abonnement ou de mise en ligne supplémentaire n\'est appliqué.',
  },
  {
    id: 'immo-2',
    category: 'immo',
    categoryLabel: 'Hôtes Immobiliers',
    question: 'Quand et comment les revenus sont-ils versés aux propriétaires ?',
    answer: 'Les reversements (payouts) sont déclenchés automatiquement par virement bancaire marocain (RIB 24 chiffres) 24 heures après le check-in effectif du voyageur. Une attestation de revenus certifiée conforme est téléchargeable depuis votre Espace Hôte.',
  },
  {
    id: 'auto-1',
    category: 'auto',
    categoryLabel: 'Loueurs Auto',
    question: 'Quelles sont les conditions pour inscrire une agence ou des véhicules ?',
    answer: 'Les loueurs doivent être des professionnels enregistrés au Registre de Commerce (RC), disposer d\'une patente en vigueur, et fournir une assurance tous risques pour chaque véhicule de la flotte. La modération Super-Admin valide les documents sous 24h avant activation.',
  },
  {
    id: 'auto-2',
    category: 'auto',
    categoryLabel: 'Loueurs Auto',
    question: 'Comment gérer les livraisons aux aéroports marocains ?',
    answer: 'Tiki.ma couvre 9 aéroports internationaux au Maroc (Casablanca CMN, Marrakech RAK, Agadir AGA, Tanger TNG, Rabat RBA, Fès FEZ, Oujda, Nador, Ouarzazate). Vous pouvez configurer des points de livraison aéroport et assigner vos chauffeurs via le module Flotte & Chauffeurs.',
  },
  {
    id: 'cmi-1',
    category: 'cmi',
    categoryLabel: 'Paiements & Séquestre CMI',
    question: 'Qu\'est-ce que la garantie « Tiki Guard » ?',
    answer: 'Tiki Guard est notre protocole de protection totale : garantie d\'actifs 100% vérifiés physiquement, conformité des photos sans filtre trompeur, séquestre des fonds jusqu\'à validation du séjour, et assistance locale 7j/7 en cas de litige avec déblocage ou remboursement arbitré sous 72h maximum.',
  },
  {
    id: 'cmi-2',
    category: 'cmi',
    categoryLabel: 'Paiements & Séquestre CMI',
    question: 'Les paiements sont-ils conformes à la réglementation CNDP ?',
    answer: 'Oui, Tiki Maroc est en parfaite conformité avec la loi marocaine n° 09-08 relative à la protection des personnes physiques à l\'égard du traitement des données à caractère personnel (Dahir n° 1-09-15). Toutes les transactions bancaires sont chiffrées selon les standards bancaires CMI et PCI-DSS.',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'Toutes les catégories' },
  { id: 'voyageur', label: 'Voyageurs' },
  { id: 'immo', label: 'Hôtes Immobiliers' },
  { id: 'auto', label: 'Loueurs Auto' },
  { id: 'cmi', label: 'Paiements & Séquestre CMI' },
];

export const HelpPage = () => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openItems, setOpenItems] = useState({});

  const toggleItem = (id) => {
    setOpenItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredFaqs = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="w-full bg-[#f8fafc] min-h-screen py-10" style={{ paddingLeft: '32px', paddingRight: '32px' }}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        
        {/* En-tête Hero */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0a2540 0%, #1451f1 100%)',
            borderRadius: '24px',
            padding: '48px 36px',
            color: '#ffffff',
            boxShadow: '0 20px 40px rgba(10, 37, 64, 0.15)',
            marginBottom: '36px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 14px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.15)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              fontSize: '0.8rem',
              fontWeight: 700,
              marginBottom: '16px',
            }}
          >
            <span>🇲🇦</span>
            <span>Support Client & Assistance Technique Maroc</span>
          </div>

          <h1 style={{ fontSize: '2.4rem', fontWeight: 900, margin: '0 0 12px 0', letterSpacing: '-0.02em' }}>
            Centre d'Aide &amp; FAQ Officielle
          </h1>
          <p style={{ fontSize: '1.05rem', color: '#e0e7ff', maxWidth: '640px', margin: '0 auto 28px', lineHeight: 1.5 }}>
            Retrouvez toutes les réponses concernant vos réservations, le séquestre CMI, la gestion des hébergements et la location automobile au Maroc.
          </p>

          {/* Barre de Recherche */}
          <div style={{ maxWidth: '600px', margin: '0 auto', position: 'relative' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une question (ex: caution, commission 8%, CMI, annulation)..."
              style={{
                width: '100%',
                padding: '14px 20px 14px 46px',
                borderRadius: '14px',
                border: 'none',
                fontSize: '0.95rem',
                color: '#0f172a',
                background: '#ffffff',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
                boxSizing: 'border-box',
                outline: 'none',
              }}
            />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#64748b"
              strokeWidth="2.5"
              style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '1.1rem',
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
            )}
          </div>
        </div>

        {/* Filtres par Catégorie */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '28px', justifyContent: 'center' }}>
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                style={{
                  padding: '9px 18px',
                  borderRadius: '999px',
                  border: isActive ? '1px solid #1451f1' : '1px solid #cbd5e1',
                  background: isActive ? '#1451f1' : '#ffffff',
                  color: isActive ? '#ffffff' : '#334155',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isActive ? '0 4px 12px rgba(20, 81, 241, 0.25)' : 'none',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Liste des Questions / Réponses */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '40px' }}>
          {filteredFaqs.length === 0 ? (
            <div
              style={{
                background: '#ffffff',
                border: '1px dashed #cbd5e1',
                borderRadius: '16px',
                padding: '48px 24px',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
              <h3 style={{ margin: '0 0 6px 0', color: '#0f172a', fontWeight: 800 }}>Aucune question trouvée</h3>
              <p style={{ margin: 0, fontSize: '0.9rem' }}>
                Essayez d'autres mots-clés ou consultez nos conseillers via la page contact.
              </p>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openItems[faq.id];
              return (
                <div
                  key={faq.id}
                  style={{
                    background: '#ffffff',
                    border: isOpen ? '1.5px solid #1451f1' : '1px solid #e2e8f0',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    transition: 'all 0.2s ease',
                    boxShadow: isOpen ? '0 8px 20px rgba(20, 81, 241, 0.08)' : '0 1px 3px rgba(0, 0, 0, 0.02)',
                  }}
                >
                  <div
                    onClick={() => toggleItem(faq.id)}
                    style={{
                      padding: '18px 22px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: '#1451f1',
                          background: '#eff6ff',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {faq.categoryLabel}
                      </span>
                      <strong style={{ fontSize: '0.98rem', color: '#0f172a', fontWeight: 700 }}>
                        {faq.question}
                      </strong>
                    </div>

                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        background: isOpen ? '#1451f1' : '#f1f5f9',
                        color: isOpen ? '#ffffff' : '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'transform 0.2s ease',
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </div>
                  </div>

                  {isOpen && (
                    <div
                      style={{
                        padding: '0 22px 20px 22px',
                        color: '#475569',
                        fontSize: '0.92rem',
                        lineHeight: 1.65,
                        borderTop: '1px solid #f1f5f9',
                        paddingTop: '14px',
                      }}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Bloc d'Assistance Complémentaire */}
        <div
          style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
            border: '1px solid #bfdbfe',
            borderRadius: '20px',
            padding: '28px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 6px 0', fontSize: '1.25rem', fontWeight: 800, color: '#1e3a8a' }}>
              Vous n'avez pas trouvé votre réponse ?
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#1e40af' }}>
              Nos conseillers locaux sont joignables 7j/7 pour vous assister dans vos démarches.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link
              to="/contact"
              style={{
                background: '#1451f1',
                color: '#ffffff',
                padding: '12px 22px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.88rem',
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(20, 81, 241, 0.3)',
              }}
            >
              Envoyer un message
            </Link>
            <a
              href="tel:+212522000000"
              style={{
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                padding: '12px 20px',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '0.88rem',
                textDecoration: 'none',
              }}
            >
              📞 +212 5 22 00 00 00
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};

export default HelpPage;
