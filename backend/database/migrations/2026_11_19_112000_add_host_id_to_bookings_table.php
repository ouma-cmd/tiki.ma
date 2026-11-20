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
        if (Schema::hasTable('bookings') && !Schema::hasColumn('bookings', 'host_id')) {
            Schema::table('bookings', function (Blueprint $table) {
                $table->foreignId('host_id')->nullable()->after('client_id')->constrained('users')->nullOnDelete();
            });

            // Mettre à jour les réservations existantes avec l'hôte du logement ou véhicule
            try {
                DB::statement("
                    UPDATE bookings b
                    LEFT JOIN properties p ON b.property_id = p.id
                    LEFT JOIN cars c ON b.car_id = c.id
                    SET b.host_id = COALESCE(p.user_id, p.host_id, c.user_id)
                    WHERE b.host_id IS NULL
                ");
            } catch (\Exception $e) {
                // Silencieux si pas de données
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('bookings') && Schema::hasColumn('bookings', 'host_id')) {
            Schema::table('bookings', function (Blueprint $table) {
                $table->dropForeign(['host_id']);
                $table->dropColumn('host_id');
            });
        }
    }
};
