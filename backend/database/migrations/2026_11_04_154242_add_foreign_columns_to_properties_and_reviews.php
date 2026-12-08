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
        // 1. Mise à jour de la table 'properties'
        Schema::table('properties', function (Blueprint $table) {
            if (!Schema::hasColumn('properties', 'user_id')) {
                $table->unsignedBigInteger('user_id')->nullable()->after('id');
            }
            if (!Schema::hasColumn('properties', 'title')) {
                $table->string('title')->nullable()->after('name');
            }
        });

        // Remplir user_id = host_id et title = name
        DB::statement("UPDATE properties SET user_id = host_id WHERE user_id IS NULL AND host_id IS NOT NULL");
        DB::statement("UPDATE properties SET title = name WHERE title IS NULL AND name IS NOT NULL");

        // 2. Mise à jour de la table 'reviews'
        Schema::table('reviews', function (Blueprint $table) {
            if (!Schema::hasColumn('reviews', 'user_id')) {
                $table->unsignedBigInteger('user_id')->nullable()->after('id');
            }
            if (!Schema::hasColumn('reviews', 'property_id')) {
                $table->unsignedBigInteger('property_id')->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('reviews', 'car_id')) {
                $table->unsignedBigInteger('car_id')->nullable()->after('property_id');
            }
        });

        // Remplir property_id et car_id depuis reviewable_id / reviewable_type
        DB::statement("UPDATE reviews SET property_id = reviewable_id WHERE reviewable_type = 'property' AND property_id IS NULL");
        DB::statement("UPDATE reviews SET car_id = reviewable_id WHERE reviewable_type = 'car' AND car_id IS NULL");

        // Associer user_id aux auteurs connus dans la table users (compatible MySQL & SQLite)
        if (DB::getDriverName() === 'mysql') {
            DB::statement("
                UPDATE reviews r
                JOIN users u ON LOWER(TRIM(u.name)) = LOWER(TRIM(r.author))
                SET r.user_id = u.id
                WHERE r.user_id IS NULL
            ");
        } else {
            DB::statement("
                UPDATE reviews
                SET user_id = (
                    SELECT u.id FROM users u
                    WHERE LOWER(TRIM(u.name)) = LOWER(TRIM(reviews.author))
                    LIMIT 1
                )
                WHERE user_id IS NULL
            ");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('reviews', function (Blueprint $table) {
            if (Schema::hasColumn('reviews', 'car_id')) $table->dropColumn('car_id');
            if (Schema::hasColumn('reviews', 'property_id')) $table->dropColumn('property_id');
            if (Schema::hasColumn('reviews', 'user_id')) $table->dropColumn('user_id');
        });

        Schema::table('properties', function (Blueprint $table) {
            if (Schema::hasColumn('properties', 'title')) $table->dropColumn('title');
            if (Schema::hasColumn('properties', 'user_id')) $table->dropColumn('user_id');
        });
    }
};
