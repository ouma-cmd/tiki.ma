<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('vehicle_availabilities')) {
            Schema::create('vehicle_availabilities', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->date('start_date');
                $table->date('end_date');
                $table->string('reason')->nullable()->default('Maintenance mécanique & révision');
                $table->string('type')->default('maintenance'); // maintenance, revision, blocked
                $table->string('status')->default('active');
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('car_hubs')) {
            Schema::create('car_hubs', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->string('hub_key'); // rak, cmn, oncf, hotel
                $table->string('hub_name');
                $table->boolean('is_active')->default(true);
                $table->decimal('extra_fee', 10, 2)->default(0);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('cars') && !Schema::hasColumn('cars', 'allowed_hubs')) {
            Schema::table('cars', function (Blueprint $table) {
                $table->json('allowed_hubs')->nullable()->after('status');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_availabilities');
        Schema::dropIfExists('car_hubs');
        if (Schema::hasTable('cars') && Schema::hasColumn('cars', 'allowed_hubs')) {
            Schema::table('cars', function (Blueprint $table) {
                $table->dropColumn('allowed_hubs');
            });
        }
    }
};
