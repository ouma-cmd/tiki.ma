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
            $table->string('company_name')->nullable()->after('avatar');
            $table->string('license_number')->nullable()->after('company_name');
            $table->string('rib')->nullable()->after('license_number');
            $table->string('bank_name')->nullable()->after('rib');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['company_name', 'license_number', 'rib', 'bank_name']);
        });
    }
};
