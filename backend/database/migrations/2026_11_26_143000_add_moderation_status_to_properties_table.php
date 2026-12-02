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
        Schema::table('properties', function (Blueprint $table) {
            if (!Schema::hasColumn('properties', 'moderation_status')) {
                $table->string('moderation_status', 30)->default('pending')->after('status');
            }
            if (!Schema::hasColumn('properties', 'is_online')) {
                $table->boolean('is_online')->default(true)->after('moderation_status');
            }
            if (!Schema::hasColumn('properties', 'rejection_reason')) {
                $table->text('rejection_reason')->nullable()->after('is_online');
            }
        });

        // Mettre à jour les données existantes pour cohérence
        DB::table('properties')->whereIn('status', ['approved', 'En ligne', 'published', 'active', 'actif'])->update([
            'moderation_status' => 'approved',
            'is_online' => true,
        ]);

        DB::table('properties')->whereIn('status', ['rejected', 'rejetee', 'rejetée'])->update([
            'moderation_status' => 'rejected',
            'is_online' => false,
        ]);

        DB::table('properties')->whereIn('status', ['pending', 'en_attente', 'attente', 'En attente', 'pending_approval'])->update([
            'moderation_status' => 'pending',
            'is_online' => false,
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            if (Schema::hasColumn('properties', 'rejection_reason')) {
                $table->dropColumn('rejection_reason');
            }
            if (Schema::hasColumn('properties', 'is_online')) {
                $table->dropColumn('is_online');
            }
            if (Schema::hasColumn('properties', 'moderation_status')) {
                $table->dropColumn('moderation_status');
            }
        });
    }
};
