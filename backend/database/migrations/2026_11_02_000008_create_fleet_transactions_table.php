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
        Schema::create('fleet_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->unique()->nullable();
            $table->date('transaction_date');
            $table->string('designation');
            $table->string('type'); // 'Encaissement réservation', 'Paie chauffeur', 'Frais d\'exploitation'
            $table->decimal('amount', 12, 2);
            $table->string('status')->default('Effectué'); // 'Versé', 'Effectué', 'Comptabilisé'
            $table->string('status_tag')->default('g');    // 'g', 'b', 'a'
            $table->foreignId('booking_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->foreignId('car_id')->nullable()->constrained('cars')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('fleet_transactions');
    }
};
