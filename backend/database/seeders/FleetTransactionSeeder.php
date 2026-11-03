<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\FleetTransaction;
use App\Models\Booking;

class FleetTransactionSeeder extends Seeder
{
    public function run(): void
    {
        if (FleetTransaction::count() > 0) {
            return;
        }

        $transactions = [
            [
                'reference' => 'TRX-2026-001',
                'transaction_date' => '2026-11-14',
                'designation' => 'Location Mercedes S500 — M. Diaz',
                'type' => 'Encaissement réservation',
                'amount' => 11200.00,
                'status' => 'Versé',
                'status_tag' => 'g',
            ],
            [
                'reference' => 'TRX-2026-002',
                'transaction_date' => '2026-11-12',
                'designation' => 'Virement salaire Hamid B. (Chauffeur)',
                'type' => 'Paie chauffeur',
                'amount' => -3500.00,
                'status' => 'Effectué',
                'status_tag' => 'g',
            ],
            [
                'reference' => 'TRX-2026-003',
                'transaction_date' => '2026-11-10',
                'designation' => 'Location Tesla Model Y — Mme Martin',
                'type' => 'Encaissement réservation',
                'amount' => 7500.00,
                'status' => 'Versé',
                'status_tag' => 'g',
            ],
            [
                'reference' => 'TRX-2026-004',
                'transaction_date' => '2026-11-08',
                'designation' => 'Facture Carburant TotalEnergies CMN',
                'type' => 'Frais d\'exploitation',
                'amount' => -1850.00,
                'status' => 'Comptabilisé',
                'status_tag' => 'b',
            ],
            [
                'reference' => 'TRX-2026-005',
                'transaction_date' => '2026-11-06',
                'designation' => 'Location Porsche Cayenne GTS — Carlos Diaz',
                'type' => 'Encaissement réservation',
                'amount' => 12800.00,
                'status' => 'Versé',
                'status_tag' => 'g',
            ],
            [
                'reference' => 'TRX-2026-006',
                'transaction_date' => '2026-11-05',
                'designation' => 'Virement salaire Mehdi K. (Chauffeur)',
                'type' => 'Paie chauffeur',
                'amount' => -3600.00,
                'status' => 'Effectué',
                'status_tag' => 'g',
            ],
            [
                'reference' => 'TRX-2026-007',
                'transaction_date' => '2026-11-04',
                'designation' => 'Entretien périodique & Révision Fleet RAK',
                'type' => 'Frais d\'exploitation',
                'amount' => -2750.00,
                'status' => 'Comptabilisé',
                'status_tag' => 'b',
            ],
            [
                'reference' => 'TRX-2026-008',
                'transaction_date' => '2026-11-02',
                'designation' => 'Location Land Rover Defender 110 — Emma Watson',
                'type' => 'Encaissement réservation',
                'amount' => 24800.00,
                'status' => 'Versé',
                'status_tag' => 'g',
            ],
        ];

        foreach ($transactions as $t) {
            FleetTransaction::create($t);
        }
    }
}
