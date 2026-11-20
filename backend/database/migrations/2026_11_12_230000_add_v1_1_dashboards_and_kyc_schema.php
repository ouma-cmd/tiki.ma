<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations for Dashboards V1.1, financial aliases, KYC/KYB & audit logs.
     */
    public function up(): void
    {
        // 1. Colonnes financières explicites sur bookings
        Schema::table('bookings', function (Blueprint $table) {
            if (!Schema::hasColumn('bookings', 'gross_amount')) {
                $table->decimal('gross_amount', 10, 2)->default(0)->after('total_amount');
            }
            if (!Schema::hasColumn('bookings', 'balance_due')) {
                $table->decimal('balance_due', 10, 2)->default(0)->after('balance_amount');
            }
            if (!Schema::hasColumn('bookings', 'tiki_commission')) {
                $table->decimal('tiki_commission', 10, 2)->default(0)->after('commission_amount');
            }
            if (!Schema::hasColumn('bookings', 'net_provider_amount')) {
                $table->decimal('net_provider_amount', 10, 2)->default(0)->after('payout_amount');
            }
        });

        // Synchroniser les valeurs existantes de bookings
        DB::statement("UPDATE bookings SET 
            gross_amount = IF(total_amount > 0, total_amount, IF(total_price > 0, total_price, 0)),
            balance_due = IF(balance_amount > 0, balance_amount, 0),
            tiki_commission = IF(commission_amount > 0, commission_amount, ROUND(IF(total_amount > 0, total_amount, total_price) * 0.08, 2)),
            net_provider_amount = IF(payout_amount > 0, payout_amount, ROUND(IF(total_amount > 0, total_amount, total_price) * 0.92, 2))
        ");

        // 2. Table KYC / KYB pour la modération SuperAdmin
        if (!Schema::hasTable('kyc_requests')) {
            Schema::create('kyc_requests', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('reference')->unique()->nullable();
                $table->string('entity')->nullable();
                $table->string('type')->default('Hôte Particulier (KYC)'); // 'Loueur Automobile (KYB)', 'Hôte Particulier (KYC)', 'Conciergerie (KYB)'
                $table->text('doc')->nullable();
                $table->string('status')->default('pending'); // 'pending', 'approved', 'rejected'
                $table->text('rejection_reason')->nullable();
                $table->timestamps();
            });

            // Initialiser quelques dossiers KYC pour test & démo
            DB::table('kyc_requests')->insert([
                [
                    'reference' => 'KYC-501',
                    'entity' => 'Atlas Auto Fleet SARL',
                    'type' => 'Loueur Automobile (KYB)',
                    'doc' => 'Registre de commerce + Patente + CIN Gérant',
                    'status' => 'pending',
                    'created_at' => now()->subHours(5),
                    'updated_at' => now()->subHours(5),
                ],
                [
                    'reference' => 'KYC-502',
                    'entity' => 'Tariq Benmansour',
                    'type' => 'Hôte Particulier (KYC)',
                    'doc' => 'CIN marocaine recto-verso + Titre foncier',
                    'status' => 'pending',
                    'created_at' => now()->subHours(8),
                    'updated_at' => now()->subHours(8),
                ],
                [
                    'reference' => 'KYC-503',
                    'entity' => 'Prestige Concierge Tanger',
                    'type' => 'Conciergerie (KYB)',
                    'doc' => 'Statuts société + RC Tanger + Justificatif IBAN Attijariwafa',
                    'status' => 'pending',
                    'created_at' => now()->subHours(12),
                    'updated_at' => now()->subHours(12),
                ],
            ]);
        }

        // 3. Table des logs d'audit pour le SuperAdmin
        if (!Schema::hasTable('audit_logs')) {
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('action');
                $table->string('entity_type')->nullable();
                $table->string('entity_id')->nullable();
                $table->text('details')->nullable();
                $table->string('ip_address')->nullable();
                $table->timestamps();
            });

            // Initialiser quelques logs d'audit
            DB::table('audit_logs')->insert([
                [
                    'action' => 'VALIDATION_CMI',
                    'entity_type' => 'Booking',
                    'entity_id' => 'BK-IM-104',
                    'details' => 'Paiement CMI 3D-Secure 6 600 MAD validé avec succès (Riad Anour).',
                    'ip_address' => '196.200.180.12',
                    'created_at' => now()->subMinutes(15),
                    'updated_at' => now()->subMinutes(15),
                ],
                [
                    'action' => 'ACCORD_LOUER_AUTO',
                    'entity_type' => 'CarBooking',
                    'entity_id' => 'BK-AU-298',
                    'details' => 'Réservation Dacia Duster acceptée par le loueur Atlas Rent.',
                    'ip_address' => '105.158.42.9',
                    'created_at' => now()->subHours(2),
                    'updated_at' => now()->subHours(2),
                ],
                [
                    'action' => 'APPROBATION_ANNONCE',
                    'entity_type' => 'Property',
                    'entity_id' => 'PROP-12',
                    'details' => 'Annonce Riad Médina validée par la modération Tiki.',
                    'ip_address' => '41.140.75.2',
                    'created_at' => now()->subHours(4),
                    'updated_at' => now()->subHours(4),
                ],
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['gross_amount', 'balance_due', 'tiki_commission', 'net_provider_amount']);
        });
        Schema::dropIfExists('kyc_requests');
        Schema::dropIfExists('audit_logs');
    }
};
