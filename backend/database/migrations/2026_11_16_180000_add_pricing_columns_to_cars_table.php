<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cars', function (Blueprint $table) {
            if (!Schema::hasColumn('cars', 'daily_rate')) {
                $table->decimal('daily_rate', 10, 2)->nullable()->after('pricePerDay');
            }
            if (!Schema::hasColumn('cars', 'deposit_amount')) {
                $table->decimal('deposit_amount', 10, 2)->nullable()->after('deposit');
            }
            if (!Schema::hasColumn('cars', 'caution_cmi')) {
                $table->decimal('caution_cmi', 10, 2)->nullable()->after('deposit_amount');
            }
            if (!Schema::hasColumn('cars', 'mileage_policy')) {
                $table->string('mileage_policy', 100)->default('unlimited')->after('caution_cmi');
            }
            if (!Schema::hasColumn('cars', 'extra_km_price')) {
                $table->decimal('extra_km_price', 8, 2)->default(2.50)->after('mileage_policy');
            }
            if (!Schema::hasColumn('cars', 'discount_7_days')) {
                $table->integer('discount_7_days')->default(10)->after('extra_km_price');
            }
            if (!Schema::hasColumn('cars', 'discount_14_days')) {
                $table->integer('discount_14_days')->default(20)->after('discount_7_days');
            }
            if (!Schema::hasColumn('cars', 'extras')) {
                $table->json('extras')->nullable()->after('discount_14_days');
            }
        });
    }

    public function down(): void
    {
        Schema::table('cars', function (Blueprint $table) {
            $cols = ['daily_rate', 'deposit_amount', 'caution_cmi', 'mileage_policy', 'extra_km_price', 'discount_7_days', 'discount_14_days', 'extras'];
            foreach ($cols as $col) {
                if (Schema::hasColumn('cars', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
