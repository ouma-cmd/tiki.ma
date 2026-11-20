# TIKI MAROC (tiki.ma) — Plateforme Complète Conforme au Cahier des Charges (v1.1)

Ce projet intègre l'ensemble des spécifications fonctionnelles, écrans et workflows prévus dans le **Cahier des Charges Fonctionnel & Technique (v1.1)** ainsi que le design fidèle à la maquette fournie.

---

## 🧭 Inventaire des Écrans Intégrés (Section 8 du CDC)

Vous pouvez naviguer entre toutes les vues via la **barre de navigation supérieure (Top Switcher)** ou via les interactions naturelles du site :

1. **🏠 Accueil (Maquette Design) :**
   - En-tête avec navigation (`Tout voir`, `Logements`, `Voitures`, `Services`), profil et switch de langue.
   - Barre de recherche flottante (Destination avec sélecteur de villes marocaines, Dates, Voyageurs).
   - Hero Banner avec boutons et accès rapide (`Immobilier`, `Auto`, `Services`).
   - Carrousels thématiques :
     - *Coups de cœur Tiki*
     - *Riads · Médinas du Maroc* (Terracotta)
     - *Villas · Piscines et océan* (Émeraude)
     - *Appartements · Urbain* (Bleu)
     - *Conciergerie auto · Exclusif Maroc* (Flotte Dacia, Mercedes, Porsche, Land Cruiser, Multivan, Tesla)
   - Bandeau de réassurance (SSL 256-bit, Voyageurs vérifiés, Conciergerie, Support 24/7).
   - Compteurs statistiques (4 200+ Logements, 350+ Véhicules, 12 Villes, Note 4,9).

2. **Recherche & Carte Interactive Synchronisée (Section 3.4 & REC-01 / REC-02) :**
   - Affichage scindé : Liste des résultats à gauche, **Carte interactive Leaflet OpenStreetMap** à droite.
   - **Marqueurs de prix en MAD** géolocalisés (Marrakech, Agadir, Casablanca, Tanger, Rabat, Fès, Essaouira, Chefchaouen).
   - Bouton flottant « *Rechercher dans cette zone* » lors du déplacement de la carte.
   - Filtres dynamiques : Tous, Logements, Voitures, Riads, Villas, SUV/4x4.

3. **Fiche Détail Complète (Section 3 & 4) :**
   - Galerie photos HD.
   - Descriptif, note, avis vérifiés et profil hôte validé CNDP.
   - **Pour les voitures (Section 3 v1.1) :** Affichage explicite de la caution en MAD, kilométrage inclus, politique carburant, assurance & franchise, âge minimum et permis requis, checklist état des lieux.
   - **Pour les logements (Section 4 v1.1) :** Capacité (chambres, lits, SDB), règles de séjour, politique d'annulation.
   - **Module de Devis en direct (Section 11.1) :** Calcul du prix de base selon la durée, frais de ménage, frais de service Tiki, et option **Acompte de 30%** vs **Paiement intégral**.

4. **🔑 Espace Fournisseur « Hoster » (Section 5 & 5.4) :**
   - Tableau de bord hôte avec indicateurs clés : Revenus nets estimés, Demandes en attente, Taux d'acceptation, Annonces actives.
   - **Workflow d'acceptation obligatoire (Section 2) :** Boutons interactifs pour **Accepter** ou **Refuser** une réservation en attente.
   - Assistant de publication d'annonce (*Wizard* modal) pour ajouter un nouveau logement ou véhicule.
   - Grand livre des reversements (*Payouts*) avec montant brut, commission Tiki (10%) et net à verser.

5. **Espace Voyageur / Mes Réservations (Section 6) :**
   - Suivi en temps réel du cycle de réservation :
     - *En attente de l'hôte*
     - *Acceptée par l'hôte — Solde exigible*
     - *✓ Réservation confirmée*
   - Suivi financier : Acompte 30% réglé et solde restant dû.
   - Téléchargement du reçu officiel Tiki Maroc.

6. **Back-Office d'Administration Tiki Maroc (Section 7) :**
   - Tableau de bord de pilotage : Volume Brut Réservé (GMV), Commissions Tiki, Dossiers KYC.
   - **Module de modération KYC / KYB (CNDP) :** Vérification des pièces d'identité, registres de commerce et attestations avec bouton de validation administrative.
   - Grand livre financier et journal d'audit des transactions.

---

## 🌐 Support Bilingue Français / Arabe (RTL Natif - Section 7)
- Cliquez sur le bouton de langue `FR` / `AR` dans l'en-tête pour basculer instantanément en **Arabe avec mise en page RTL native** (direction inversée, typographie *Cairo*, et textes traduits).

## Mode Maquette vs Photos Réelles
- Un bouton flottant situé en bas à droite permet de basculer à tout moment entre les **illustrations vectorielles minimalistes de la maquette** et des **photos réelles marocaines haute définition**.

---

## 💻 Lancer le projet
Il suffit d'ouvrir le fichier [index.html](file:///c:/Users/el/Desktop/tiki_ma/index.html) dans n'importe quel navigateur ou d'exécuter un serveur local :
```bash
python -m http.server 8000
```
Puis d'accéder à `http://localhost:8000`.
