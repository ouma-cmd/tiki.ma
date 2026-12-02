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
        if (Schema::hasTable('payments') && !Schema::hasColumn('payments', 'label')) {
            Schema::table('payments', function (Blueprint $table) {
                $table->string('label')->nullable()->after('reference');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('payments') && Schema::hasColumn('payments', 'label')) {
            Schema::table('payments', function (Blueprint $table) {
                $table->dropColumn('label');
            });
        }
    }
};
