<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->string('reviewable_type')->default('property'); // 'property', 'car', 'user'
            $table->unsignedBigInteger('reviewable_id')->nullable();
            $table->string('author');
            $table->string('avatar')->nullable();
            $table->string('date')->nullable();
            $table->decimal('rating', 3, 2)->default(5.0);
            $table->text('comment')->nullable();
            $table->string('label')->nullable();
            $table->integer('score')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
