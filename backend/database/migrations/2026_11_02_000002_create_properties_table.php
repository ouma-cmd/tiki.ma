<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type'); // 'Riad', 'Villa', 'Appartement'
            $table->string('city');
            $table->decimal('price', 10, 2); // MAD / nuit
            $table->decimal('rating', 3, 2)->default(4.90);
            $table->integer('bedrooms')->default(1);
            $table->integer('bathrooms')->default(1);
            $table->integer('guests')->default(2);
            $table->json('amenities')->nullable();
            $table->string('tag')->nullable();
            $table->integer('reviewsCount')->default(0);
            $table->string('image')->nullable();
            $table->json('gallery')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->foreignId('host_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('properties');
    }
};
