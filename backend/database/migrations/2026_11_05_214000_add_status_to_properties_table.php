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
        if (!Schema::hasColumn('properties', 'status')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->string('status', 30)->default('approved')->after('type');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('properties', 'status')) {
            Schema::table('properties', function (Blueprint $table) {
                $table->dropColumn('status');
            });
        }
    }
};
