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
        if (Schema::hasTable('host_settings')) {
            $cols = Schema::getColumnListing('host_settings');
            Schema::table('host_settings', function (Blueprint $table) use ($cols) {
                if (!in_array('agency_name', $cols)) {
                    $table->string('agency_name', 255)->nullable()->after('company_name');
                }
                if (!in_array('rc_and_license', $cols)) {
                    $table->string('rc_and_license', 255)->nullable()->after('rc_number');
                }
                if (!in_array('emergency_phone', $cols)) {
                    $table->string('emergency_phone', 50)->nullable()->after('rc_and_license');
                }
                if (!in_array('account_holder', $cols)) {
                    $table->string('account_holder', 255)->nullable()->after('bank_name');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('host_settings')) {
            Schema::table('host_settings', function (Blueprint $table) {
                $cols = Schema::getColumnListing('host_settings');
                $toDrop = array_intersect(['agency_name', 'rc_and_license', 'emergency_phone', 'account_holder'], $cols);
                if (!empty($toDrop)) {
                    $table->dropColumn($toDrop);
                }
            });
        }
    }
};
