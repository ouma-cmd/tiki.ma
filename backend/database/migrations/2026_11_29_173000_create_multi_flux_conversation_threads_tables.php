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
        if (!Schema::hasTable('conversation_threads')) {
            Schema::create('conversation_threads', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index(); // Propriétaire du compte (ex: hôte/loueur #35)
                $table->unsignedBigInteger('participant_id')->nullable()->index();
                $table->string('participant_name', 255);
                $table->string('participant_phone', 50)->nullable();
                $table->string('participant_email', 255)->nullable();
                $table->string('role_badge', 50)->default('Voyageur'); // VIP Pro, Voyageur, Locataire Auto, Support 24/7
                $table->string('stream_type', 50)->default('immo'); // immo, auto, client, support
                $table->unsignedBigInteger('asset_id')->nullable();
                $table->string('asset_title', 255)->nullable();
                $table->unsignedBigInteger('booking_id')->nullable()->index();
                $table->text('last_message')->nullable();
                $table->string('last_message_time', 50)->nullable();
                $table->integer('unread_count')->default(0);
                $table->boolean('is_online')->default(true);
                $table->timestamps();

                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            });
        }

        if (!Schema::hasTable('conversation_messages')) {
            Schema::create('conversation_messages', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('thread_id')->index();
                $table->unsignedBigInteger('sender_id')->nullable()->index();
                $table->string('sender_name', 255)->nullable();
                $table->string('sender_role', 50)->default('user'); // host, client, auto, support, system
                $table->text('body');
                $table->boolean('is_read')->default(false);
                $table->timestamp('read_at')->nullable();
                $table->timestamps();

                $table->foreign('thread_id')->references('id')->on('conversation_threads')->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('conversation_messages');
        Schema::dropIfExists('conversation_threads');
    }
};
