<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('platform_settings')) {
            Schema::create('platform_settings', function (Blueprint $table) {
                $table->id();
                $table->string('key')->unique();
                $table->text('value')->nullable();
                $table->string('group')->default('general');
                $table->string('description')->nullable();
                $table->timestamps();
            });

            // Default configuration values
            $defaults = [
                [
                    'key' => 'commission_immo',
                    'value' => '8',
                    'group' => 'commissions',
                    'description' => 'Commission Hébergements (Riads, Villas, Appartements) en %',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'commission_auto',
                    'value' => '12',
                    'group' => 'commissions',
                    'description' => 'Commission Flottes Véhicules (Agences & Loueurs) en %',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'commission_services',
                    'value' => '10',
                    'group' => 'commissions',
                    'description' => 'Commission Conciergerie & Services en %',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'caution_release_hours',
                    'value' => '72',
                    'group' => 'escrow',
                    'description' => 'Délai Déblocage Séquestre & Cautions après check-out (heures)',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'dispute_alert_threshold',
                    'value' => '50000',
                    'group' => 'risk',
                    'description' => 'Seuil Déclenchement Alerte Fraude / Litige Séquestre CMI (MAD)',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'audit_retention_years',
                    'value' => '5',
                    'group' => 'compliance',
                    'description' => 'Durée de Conservation Journal d\'Audit (années)',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'key' => 'mfa_required',
                    'value' => '1',
                    'group' => 'security',
                    'description' => 'Double facteur (2FA) obligatoire pour administrateurs',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ];

            DB::table('platform_settings')->insert($defaults);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('platform_settings');
    }
};
