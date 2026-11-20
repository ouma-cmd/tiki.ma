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
        Schema::table('transfers', function (Blueprint $table) {
            if (!Schema::hasColumn('transfers', 'user_id')) {
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->after('id');
            }
            if (!Schema::hasColumn('transfers', 'arrival_time')) {
                $table->dateTime('arrival_time')->nullable()->after('flight_number');
            }
            if (!Schema::hasColumn('transfers', 'price')) {
                $table->decimal('price', 10, 2)->default(400.00)->after('status');
            }
            if (!Schema::hasColumn('transfers', 'notes')) {
                $table->text('notes')->nullable()->after('price');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transfers', function (Blueprint $table) {
            if (Schema::hasColumn('transfers', 'user_id')) {
                $table->dropForeign(['user_id']);
                $table->dropColumn('user_id');
            }
            if (Schema::hasColumn('transfers', 'arrival_time')) {
                $table->dropColumn('arrival_time');
            }
            if (Schema::hasColumn('transfers', 'price')) {
                $table->dropColumn('price');
            }
            if (Schema::hasColumn('transfers', 'notes')) {
                $table->dropColumn('notes');
            }
        });
    }
};
