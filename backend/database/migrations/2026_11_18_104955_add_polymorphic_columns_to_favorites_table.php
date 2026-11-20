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
        Schema::table('favorites', function (Blueprint $table) {
            if (!Schema::hasColumn('favorites', 'favoritable_type')) {
                $table->string('favoritable_type', 32)->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('favorites', 'favoritable_id')) {
                $table->unsignedBigInteger('favoritable_id')->nullable()->after('favoritable_type');
            }
        });

        // Synchroniser les enregistrements existants
        DB::statement("UPDATE favorites SET favoritable_type = 'property', favoritable_id = property_id WHERE property_id IS NOT NULL AND favoritable_type IS NULL");
        DB::statement("UPDATE favorites SET favoritable_type = 'car', favoritable_id = car_id WHERE car_id IS NOT NULL AND favoritable_type IS NULL");

        Schema::table('favorites', function (Blueprint $table) {
            // Index composé pour recherche rapide
            $table->index(['user_id', 'favoritable_type', 'favoritable_id'], 'fav_user_type_id_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('favorites', function (Blueprint $table) {
            if (Schema::hasColumn('favorites', 'favoritable_type')) {
                $table->dropIndex('fav_user_type_id_idx');
                $table->dropColumn(['favoritable_type', 'favoritable_id']);
            }
        });
    }
};
