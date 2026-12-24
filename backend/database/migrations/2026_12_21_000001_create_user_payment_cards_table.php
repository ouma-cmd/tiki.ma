<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('user_payment_cards')) {
            Schema::create('user_payment_cards', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('card_holder', 120);
                $table->string('brand', 40)->default('Carte Bancaire');
                $table->string('last4', 4);
                $table->unsignedTinyInteger('expiry_month');
                $table->unsignedSmallInteger('expiry_year');
                $table->boolean('is_default')->default(false);
                $table->timestamps();

                $table->index(['user_id', 'is_default']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_payment_cards');
    }
};
