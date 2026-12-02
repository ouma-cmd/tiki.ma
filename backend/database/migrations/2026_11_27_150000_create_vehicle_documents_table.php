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
        if (!Schema::hasTable('vehicle_documents')) {
            Schema::create('vehicle_documents', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('vehicle_id')->index();
                $table->unsignedBigInteger('owner_id')->index();
                $table->string('document_type', 50)->index(); // carte_grise, assurance, visite_technique, vignette, autorisation_transport, autre
                $table->string('title', 150)->nullable();
                $table->string('file_path')->nullable();
                $table->string('file_name')->nullable();
                $table->unsignedInteger('file_size')->nullable();
                $table->string('mime_type', 100)->nullable();
                $table->string('provider', 100)->nullable(); // AXA Assurances, Sanlam, RMA, Wafa, DGI, etc.
                $table->string('policy_number', 100)->nullable();
                $table->date('issue_date')->nullable();
                $table->date('expiry_date')->nullable()->index();
                $table->string('status', 50)->default('conforme'); // conforme, valide, expire_bientot, expire, en_attente
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->foreign('vehicle_id')->references('id')->on('cars')->onDelete('cascade');
                $table->foreign('owner_id')->references('id')->on('users')->onDelete('cascade');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicle_documents');
    }
};
