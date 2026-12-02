<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['property_price_rules', 'price_rules'] as $table) {
            if (Schema::hasTable($table)) {
                Schema::table($table, function (Blueprint $t) use ($table) {
                    if (!Schema::hasColumn($table, 'weekly_discount_pct')) {
                        $t->integer('weekly_discount_pct')->default(10)->after('cleaning_fee');
                    }
                    if (!Schema::hasColumn($table, 'monthly_discount_pct')) {
                        $t->integer('monthly_discount_pct')->default(25)->after('weekly_discount_pct');
                    }
                });
            }
        }
    }

    public function down(): void
    {
        foreach (['property_price_rules', 'price_rules'] as $table) {
            if (Schema::hasTable($table)) {
                Schema::table($table, function (Blueprint $t) use ($table) {
                    if (Schema::hasColumn($table, 'weekly_discount_pct')) {
                        $t->dropColumn('weekly_discount_pct');
                    }
                    if (Schema::hasColumn($table, 'monthly_discount_pct')) {
                        $t->dropColumn('monthly_discount_pct');
                    }
                });
            }
        }
    }
};
