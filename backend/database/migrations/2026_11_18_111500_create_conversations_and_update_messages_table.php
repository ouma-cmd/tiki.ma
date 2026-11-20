<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('conversations')) {
            Schema::create('conversations', function (Blueprint $table) {
                $table->id();
                $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('host_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('booking_id')->nullable()->constrained('bookings')->nullOnDelete();
                $table->string('subject')->nullable();
                $table->timestamps();
                $table->index(['client_id', 'host_id']);
            });
        }

        if (Schema::hasTable('messages')) {
            Schema::table('messages', function (Blueprint $table) {
                if (!Schema::hasColumn('messages', 'conversation_id')) {
                    $table->foreignId('conversation_id')->nullable()->constrained('conversations')->cascadeOnDelete();
                }
                if (!Schema::hasColumn('messages', 'body')) {
                    $table->text('body')->nullable();
                }
                if (!Schema::hasColumn('messages', 'read_at')) {
                    $table->timestamp('read_at')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('messages')) {
            Schema::table('messages', function (Blueprint $table) {
                if (Schema::hasColumn('messages', 'conversation_id')) {
                    $table->dropForeign(['conversation_id']);
                    $table->dropColumn('conversation_id');
                }
                if (Schema::hasColumn('messages', 'body')) {
                    $table->dropColumn('body');
                }
                if (Schema::hasColumn('messages', 'read_at')) {
                    $table->dropColumn('read_at');
                }
            });
        }
        Schema::dropIfExists('conversations');
    }
};
