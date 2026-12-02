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
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'two_factor_enabled')) {
                $table->boolean('two_factor_enabled')->default(true)->after('bank_name');
            }
            if (!Schema::hasColumn('users', 'two_factor_methods')) {
                $table->string('two_factor_methods', 255)->default('SMS & App Authenticator')->after('two_factor_enabled');
            }
            if (!Schema::hasColumn('users', 'cndp_reference')) {
                $table->string('cndp_reference', 100)->default('CNDP-A-2024-892')->after('two_factor_methods');
            }
            if (!Schema::hasColumn('users', 'cndp_valid_until')) {
                $table->date('cndp_valid_until')->nullable()->after('cndp_reference');
            }
            if (!Schema::hasColumn('users', 'transport_license_ref')) {
                $table->string('transport_license_ref', 100)->default('AGR-MIN-TRANSP-2023-441')->after('cndp_valid_until');
            }
            if (!Schema::hasColumn('users', 'transport_license_valid_until')) {
                $table->date('transport_license_valid_until')->nullable()->after('transport_license_ref');
            }
            if (!Schema::hasColumn('users', 'accreditations_verified_at')) {
                $table->timestamp('accreditations_verified_at')->nullable()->after('transport_license_valid_until');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'two_factor_enabled',
                'two_factor_methods',
                'cndp_reference',
                'cndp_valid_until',
                'transport_license_ref',
                'transport_license_valid_until',
                'accreditations_verified_at'
            ]);
        });
    }
};
