<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations for Cahier des Charges V1.1 (Amendements du 09 Novembre 2026).
     */
    public function up(): void
    {
        // 1. Mise à jour de la table bookings pour le cycle V1.1 et le Grand Livre Financier
        Schema::table('bookings', function (Blueprint $table) {
            if (!Schema::hasColumn('bookings', 'total_amount')) {
                $table->decimal('total_amount', 10, 2)->default(0)->after('total_price');
            }
            if (!Schema::hasColumn('bookings', 'deposit_amount')) {
                $table->decimal('deposit_amount', 10, 2)->default(0)->after('total_amount');
            }
            if (!Schema::hasColumn('bookings', 'balance_amount')) {
                $table->decimal('balance_amount', 10, 2)->default(0)->after('deposit_amount');
            }
            if (!Schema::hasColumn('bookings', 'commission_amount')) {
                $table->decimal('commission_amount', 10, 2)->default(0)->after('balance_amount');
            }
            if (!Schema::hasColumn('bookings', 'payout_amount')) {
                $table->decimal('payout_amount', 10, 2)->default(0)->after('commission_amount');
            }
            if (!Schema::hasColumn('bookings', 'payout_status')) {
                $table->string('payout_status')->default('en_attente')->after('payout_amount'); // 'en_attente', 'pret', 'paye'
            }
            if (!Schema::hasColumn('bookings', 'cancellation_policy')) {
                $table->string('cancellation_policy')->default('moderee')->after('payout_status'); // 'flexible', 'moderee', 'stricte'
            }
            if (!Schema::hasColumn('bookings', 'expires_at')) {
                $table->timestamp('expires_at')->nullable()->after('cancellation_policy');
            }
            if (!Schema::hasColumn('bookings', 'rejection_reason')) {
                $table->text('rejection_reason')->nullable()->after('expires_at');
            }
        });

        // 2. Mise à jour de la table cars pour les paramètres V1.1
        Schema::table('cars', function (Blueprint $table) {
            if (!Schema::hasColumn('cars', 'delivery_zones')) {
                $table->json('delivery_zones')->nullable()->after('agencies');
            }
            if (!Schema::hasColumn('cars', 'fuel_policy')) {
                $table->string('fuel_policy')->default('Plein / Plein')->after('delivery_zones');
            }
            if (!Schema::hasColumn('cars', 'mileage_included')) {
                $table->string('mileage_included')->default('250 km / jour')->after('fuel_policy');
            }
            if (!Schema::hasColumn('cars', 'extra_mileage_fee')) {
                $table->decimal('extra_mileage_fee', 8, 2)->default(2.50)->after('mileage_included');
            }
            if (!Schema::hasColumn('cars', 'min_driver_age')) {
                $table->integer('min_driver_age')->default(21)->after('extra_mileage_fee');
            }
            if (!Schema::hasColumn('cars', 'deposit_amount')) {
                $table->decimal('deposit_amount', 10, 2)->default(5000)->after('min_driver_age');
            }
            if (!Schema::hasColumn('cars', 'checklist_inventory')) {
                $table->json('checklist_inventory')->nullable()->after('deposit_amount');
            }
        });

        // 3. Mise à jour de la table properties pour les paramètres V1.1
        Schema::table('properties', function (Blueprint $table) {
            if (!Schema::hasColumn('properties', 'exact_capacity')) {
                $table->integer('exact_capacity')->default(4)->after('guests');
            }
            if (!Schema::hasColumn('properties', 'check_in_time')) {
                $table->string('check_in_time')->default('15:00')->after('exact_capacity');
            }
            if (!Schema::hasColumn('properties', 'check_out_time')) {
                $table->string('check_out_time')->default('11:00')->after('check_in_time');
            }
            if (!Schema::hasColumn('properties', 'cleaning_fee')) {
                $table->decimal('cleaning_fee', 8, 2)->default(250.00)->after('check_out_time');
            }
            if (!Schema::hasColumn('properties', 'stay_taxes')) {
                $table->decimal('stay_taxes', 8, 2)->default(25.00)->after('cleaning_fee');
            }
            if (!Schema::hasColumn('properties', 'house_rules')) {
                $table->json('house_rules')->nullable()->after('stay_taxes');
            }
        });

        // 4. Mise à jour de la table users pour le multi-rôle (RBAC V1.1)
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'roles')) {
                $table->json('roles')->nullable()->after('role');
            }
            if (!Schema::hasColumn('users', 'active_role')) {
                $table->string('active_role')->default('traveler')->after('roles');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn([
                'total_amount',
                'deposit_amount',
                'balance_amount',
                'commission_amount',
                'payout_amount',
                'payout_status',
                'cancellation_policy',
                'expires_at',
                'rejection_reason',
            ]);
        });

        Schema::table('cars', function (Blueprint $table) {
            $table->dropColumn([
                'delivery_zones',
                'fuel_policy',
                'mileage_included',
                'extra_mileage_fee',
                'min_driver_age',
                'deposit_amount',
                'checklist_inventory',
            ]);
        });

        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn([
                'exact_capacity',
                'check_in_time',
                'check_out_time',
                'cleaning_fee',
                'stay_taxes',
                'house_rules',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['roles', 'active_role']);
        });
    }
};
