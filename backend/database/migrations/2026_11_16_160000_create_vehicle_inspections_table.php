<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('vehicle_inspections')) {
            Schema::create('vehicle_inspections', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('booking_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->string('booking_reference')->nullable();
                $table->string('vehicle_title')->nullable();
                $table->string('registration_plate')->nullable();
                $table->string('client_name');
                $table->string('client_phone')->nullable();
                $table->string('inspection_type')->default('depart'); // depart, retour
                $table->integer('mileage')->default(28500);
                $table->string('fuel_level')->default('4/4 Plein');
                $table->string('body_condition')->default('RAS');
                $table->string('tires_condition')->default('Conforme');
                $table->json('accessories')->nullable();
                $table->text('observations')->nullable();
                $table->boolean('signature_certified')->default(true);
                $table->string('status')->default('valide');
                $table->string('location')->nullable();
                $table->string('scheduled_time')->nullable();
                $table->date('scheduled_date')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicle_inspections');
    }
};
