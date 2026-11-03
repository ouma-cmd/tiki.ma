import React, { useState } from 'react';
import { CITY_LISTINGS_COUNT } from '../data/constants';
import { Icon } from '../components/Icons';
import { useToast } from '../store';

export const ContactPage = () => {
  const { showToast } = useToast();
  const [selectedCityIndex, setSelectedCityIndex] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'Question sur une réservation',
    message: '',
  });

  const cityKeys = Object.keys(CITY_LISTINGS_COUNT).slice(0, 6);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      showToast('Veuillez compléter les champs signalés');
      return;
    }
    showToast('Message envoyé, réponse sous 24h');
    setFormData({
      name: '',
      email: '',
      subject: 'Question sur une réservation',
      message: '',
    });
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
              <small>Téléphone</small>
              <br />
              <b>+212 522 000 000</b>
            </div>
          </div>

          <div className="cm">
            <i>
              <Icon name="chat" />
            </i>
            <div>
              <small>WhatsApp</small>
              <br />
              <b>+212 6XX XXX XXX</b>
            </div>
          </div>

          <div className="cm">
            <i>
              <Icon name="mail" />
            </i>
            <div>
              <small>Email</small>
              <br />
              <b>hello@tiki.ma</b>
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
                className={selectedCityIndex === i ? 'on' : ''}
                onClick={() => setSelectedCityIndex(i)}
              >
                {c}
                <small>{CITY_LISTINGS_COUNT[c]} annonces</small>
              </button>
            ))}
          </div>
        </div>

        {/* Contact form */}
        <div className="f">
          <h2>Envoyez-nous un message</h2>
          <span style={{ color: 'var(--m)' }}>
            Réponse garantie sous 24h — souvent bien plus rapide.
          </span>

          <form onSubmit={handleSubmit} style={{ marginTop: '16px' }}>
            <div className="two">
              <div>
                <label>Prénom et nom</label>
                <input
                  placeholder="Votre nom"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label>Email</label>
                <input
                  type="email"
                  placeholder="email@exemple.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <label>Sujet</label>
            <select
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            >
              <option>Question sur une réservation</option>
              <option>Louer mon bien</option>
              <option>Louer un véhicule</option>
              <option>Devenir partenaire</option>
              <option>Autre</option>
            </select>

            <label>Message</label>
            <textarea
              rows="5"
              placeholder="Décrivez votre demande..."
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              required
            ></textarea>

            <button className="bt w" style={{ marginTop: '16px' }} type="submit">
              Envoyer le message
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
