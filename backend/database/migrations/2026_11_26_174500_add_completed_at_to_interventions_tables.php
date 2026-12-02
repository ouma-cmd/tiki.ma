<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('interventions')) {
            Schema::table('interventions', function (Blueprint $table) {
                if (!Schema::hasColumn('interventions', 'completed_at')) {
                    $table->timestamp('completed_at')->nullable()->after('status');
                }
            });
        }

        if (Schema::hasTable('housekeeping_tasks')) {
            Schema::table('housekeeping_tasks', function (Blueprint $table) {
                if (!Schema::hasColumn('housekeeping_tasks', 'completed_at')) {
                    $table->timestamp('completed_at')->nullable()->after('status');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('interventions') && Schema::hasColumn('interventions', 'completed_at')) {
            Schema::table('interventions', function (Blueprint $table) {
                $table->dropColumn('completed_at');
            });
        }

        if (Schema::hasTable('housekeeping_tasks') && Schema::hasColumn('housekeeping_tasks', 'completed_at')) {
            Schema::table('housekeeping_tasks', function (Blueprint $table) {
                $table->dropColumn('completed_at');
            });
        }
    }
};
