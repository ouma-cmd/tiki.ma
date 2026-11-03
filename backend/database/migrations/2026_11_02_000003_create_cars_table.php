<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cars', function (Blueprint $table) {
            $table->id();
            $table->string('brand');
            $table->string('model');
            $table->string('specs')->nullable();
            $table->decimal('pricePerDay', 10, 2);
            $table->string('tag')->nullable();
            $table->string('icon')->default('car');
            $table->json('categories')->nullable();
            $table->json('agencies')->nullable();
            $table->string('transmission')->default('Automatique');
            $table->string('fuel')->default('Essence');
            $table->integer('seats')->default(5);
            $table->integer('doors')->default(5);
            $table->string('luggage')->nullable();
            $table->string('consumption')->nullable();
            $table->decimal('deposit', 10, 2)->default(5000);
            $table->decimal('rating', 3, 2)->default(4.90);
            $table->integer('reviewsCount')->default(0);
            $table->text('description')->nullable();
            $table->json('features')->nullable();
            $table->json('photos')->nullable();
            $table->string('plate')->nullable();
            $table->string('driver')->nullable();
            $table->string('status')->default('Disponible');
            $table->decimal('tier_price_1_3', 10, 2)->nullable();
            $table->decimal('tier_price_4_7', 10, 2)->nullable();
            $table->decimal('tier_price_8_plus', 10, 2)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cars');
    }
};
