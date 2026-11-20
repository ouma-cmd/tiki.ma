<?php

use App\Models\Car;
use App\Models\Property;
use App\Models\Booking;
use App\Models\User;

require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "Mise à jour des données selon Cahier des Charges V1.1...\n";

// 1. Mise à jour des Véhicules (V1.1)
$defaultZones = [
    'Aéroport Marrakech Menara (RAK)',
    'Centre-ville Guéliz',
    'Gare ferroviaire Marrakech Ville',
    'Livraison Hôtelière & Domicile'
];
$checklist = [
    'Carrosserie (photos départ/retour)',
    'Niveau carburant initial',
    'État des pneumatiques & Roue de secours',
    'Relevé kilométrique départ',
    'Gilet de sécurité & Triangle',
    'Papiers du véhicule & Attestation assurance'
];

Car::query()->update([
    'delivery_zones' => json_encode($defaultZones),
    'fuel_policy' => 'Plein / Plein',
    'mileage_included' => '250 km / jour (Illimité dès 7j)',
    'extra_mileage_fee' => 2.50,
    'min_driver_age' => 21,
    'deposit_amount' => 5000.00,
    'checklist_inventory' => json_encode($checklist),
]);
echo "-> Véhicules mis à jour avec les paramètres V1.1\n";

// 2. Mise à jour des Propriétés (V1.1)
$houseRules = [
    'Logement strictement non-fumeur',
    'Fêtes et événements non autorisés',
    'Animaux de compagnie non admis sauf accord préalable',
    'Respect de la tranquillité du voisinage (calme après 22h00)'
];

foreach (Property::all() as $prop) {
    $prop->exact_capacity = $prop->guests ?: 4;
    $prop->check_in_time = '15:00';
    $prop->check_out_time = '11:00';
    $prop->cleaning_fee = 250.00;
    $prop->stay_taxes = 25.00;
    $prop->house_rules = $houseRules;
    $prop->save();
}
echo "-> Propriétés mises à jour avec les paramètres V1.1\n";

// 3. Mise à jour du Grand Livre Financier sur les Réservations
foreach (Booking::all() as $b) {
    $total = (float) ($b->total_price ?: 2500);
    $b->total_amount = $total;
    $b->deposit_amount = round($total * 0.30, 2);
    $b->balance_amount = round($total - $b->deposit_amount, 2);
    $isCar = !empty($b->car_id);
    $b->commission_amount = round($total * ($isCar ? 0.08 : 0.10), 2);
    $b->payout_amount = round($total - $b->commission_amount, 2);
    $b->payout_status = in_array($b->status, ['confirmed', 'completed']) ? 'pret' : 'en_attente';
    $b->cancellation_policy = 'moderee';
    $b->save();
}
echo "-> Grand Livre Financier mis à jour sur toutes les réservations\n";

// 4. Attribution des rôles cumulés aux comptes démo
$users = User::all();
foreach ($users as $u) {
    $currentRole = $u->role ?: 'traveler';
    $roles = [$currentRole];
    if (!in_array('traveler', $roles)) $roles[] = 'traveler';
    if ($currentRole === 'host' || $currentRole === 'admin') {
        if (!in_array('host', $roles)) $roles[] = 'host';
    }
    if ($currentRole === 'auto' || $currentRole === 'admin') {
        if (!in_array('auto', $roles)) $roles[] = 'auto';
    }
    // Permettre au compte admin d'avoir les 3 rôles pour tester tous les dashboards
    if ($u->email === 'admin@tiki.ma' || $currentRole === 'admin') {
        $roles = ['admin', 'traveler', 'host', 'auto'];
    }
    $u->roles = array_values(array_unique($roles));
    $u->active_role = $currentRole;
    $u->save();
}
echo "-> Profils multi-rôles RBAC initialisés pour les utilisateurs\n";

echo "Mise à jour V1.1 terminée avec succès !\n";
