<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Crée toutes les tables manquantes pour les 5 tableaux de bord complets V1.1
     */
    public function up(): void
    {
        // 1. Table Payments (Paiements CMI, Acomptes 30%, Soldes 70%)
        if (!Schema::hasTable('payments')) {
            Schema::create('payments', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('booking_id')->nullable();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('reference')->unique()->nullable();
                $table->decimal('amount', 10, 2)->default(0);
                $table->string('currency')->default('MAD');
                $table->string('payment_method')->default('CMI / Carte Bancaire');
                $table->string('type')->default('acompte'); // acompte, solde, caution, total, remboursement
                $table->string('status')->default('succeeded'); // succeeded, pending, failed, refunded
                $table->string('transaction_id')->nullable();
                $table->string('cmi_auth_code')->nullable();
                $table->string('receipt_url')->nullable();
                $table->timestamp('paid_at')->nullable();
                $table->timestamps();
            });
        }

        // 2. Table Availability Blocks (Blocages manuels & dates occupées)
        if (!Schema::hasTable('availability_blocks')) {
            Schema::create('availability_blocks', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('property_id')->nullable();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->date('start_date');
                $table->date('end_date');
                $table->string('status')->default('blocked'); // blocked, booked, maintenance, custom_price
                $table->decimal('custom_price', 10, 2)->nullable();
                $table->string('reason')->nullable();
                $table->timestamps();
            });
        }

        // 3. Table Price Rules (Tarification saisonnière & week-ends)
        if (!Schema::hasTable('price_rules')) {
            Schema::create('price_rules', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('property_id')->nullable();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->decimal('base_price', 10, 2)->default(1000);
                $table->integer('weekend_increase_pct')->default(15);
                $table->decimal('cleaning_fee', 10, 2)->default(350);
                $table->integer('min_stay_days')->default(2);
                $table->json('seasonal_adjustments')->nullable();
                $table->timestamps();
            });
        }

        // 4. Table Interventions (Ménage, maintenance, état des lieux)
        if (!Schema::hasTable('interventions')) {
            Schema::create('interventions', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('property_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->string('type')->default('menage'); // menage, maintenance, inspection, checkin
                $table->string('title');
                $table->text('description')->nullable();
                $table->string('assigned_to')->nullable();
                $table->date('scheduled_date');
                $table->string('scheduled_time')->nullable();
                $table->string('status')->default('planifie'); // planifie, en_cours, termine, annule
                $table->decimal('cost', 10, 2)->default(0);
                $table->timestamps();
            });
        }

        // 5. Table CRM Notes (Fiches clients & DGSN)
        if (!Schema::hasTable('crm_notes')) {
            Schema::create('crm_notes', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->string('client_name');
                $table->string('client_email')->nullable();
                $table->string('client_phone')->nullable();
                $table->string('cin_passport')->nullable();
                $table->string('nationality')->default('Marocaine');
                $table->string('dgsn_status')->default('conforme'); // conforme, transmis, en_attente
                $table->boolean('vip')->default(false);
                $table->text('notes')->nullable();
                $table->string('last_stay')->nullable();
                $table->decimal('total_spent', 10, 2)->default(0);
                $table->timestamps();
            });
        }

        // 6. Table Vehicle Handovers (Remises de clés & États des lieux Auto)
        if (!Schema::hasTable('vehicle_handovers')) {
            Schema::create('vehicle_handovers', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('car_id')->nullable();
                $table->unsignedBigInteger('booking_id')->nullable();
                $table->unsignedBigInteger('host_id')->nullable();
                $table->string('vehicle_title')->nullable();
                $table->string('client_name');
                $table->string('client_phone')->nullable();
                $table->string('location')->nullable();
                $table->string('type')->default('depart'); // depart, retour
                $table->integer('mileage')->default(25000);
                $table->string('fuel_level')->default('Plein 100%');
                $table->string('body_condition')->default('Bon état (0 rayure neuve)');
                $table->boolean('deposit_locked')->default(true);
                $table->string('status')->default('valide'); // valide, en_attente, signe
                $table->timestamp('handover_date')->nullable();
                $table->timestamps();
            });
        }

        // 7. Table Payouts (Reversements bancaires aux Hôtes & Loueurs)
        if (!Schema::hasTable('payouts')) {
            Schema::create('payouts', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('beneficiary_name')->nullable();
                $table->decimal('amount', 10, 2)->default(0);
                $table->string('currency')->default('MAD');
                $table->string('bank_name')->default('Attijariwafa Bank');
                $table->string('rib')->nullable();
                $table->string('reference')->unique()->nullable();
                $table->string('status')->default('en_attente'); // en_attente, pret, execute
                $table->timestamp('executed_at')->nullable();
                $table->timestamps();
            });
        }

        // 8. Table Content Reports (Modération des Avis, Signalements & Contenus)
        if (!Schema::hasTable('content_reports')) {
            Schema::create('content_reports', function (Blueprint $table) {
                $table->id();
                $table->string('type')->default('Avis Voyageur'); // Avis Voyageur, Description Annonce, Galerie Photos
                $table->string('target_title');
                $table->string('author_name')->nullable();
                $table->text('reason');
                $table->string('status')->default('pending'); // pending, approved, masked, cleaned
                $table->timestamps();
            });
        }

        // 9. Table User Documents (CIN, Passeport, Permis, Titre foncier)
        if (!Schema::hasTable('user_documents')) {
            Schema::create('user_documents', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id');
                $table->string('type'); // cin, passport, driver_license, commercial_register, title_deed
                $table->string('document_number')->nullable();
                $table->string('file_path')->nullable();
                $table->string('status')->default('pending'); // pending, verified, rejected
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // 10. Table Host Settings (Paramètres de l'agence de location ou hôte)
        if (!Schema::hasTable('host_settings')) {
            Schema::create('host_settings', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->unique();
                $table->string('company_name')->nullable();
                $table->string('patente')->nullable();
                $table->string('rc_number')->nullable();
                $table->string('narsa_agreement')->nullable();
                $table->string('bank_name')->default('Attijariwafa Bank');
                $table->string('rib')->nullable();
                $table->string('fuel_policy')->default('Plein à plein (Full-to-full)');
                $table->integer('min_driver_age')->default(21);
                $table->decimal('deposit_amount', 10, 2)->default(10000);
                $table->decimal('extra_km_price', 10, 2)->default(2.50);
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('host_settings');
        Schema::dropIfExists('user_documents');
        Schema::dropIfExists('content_reports');
        Schema::dropIfExists('payouts');
        Schema::dropIfExists('vehicle_handovers');
        Schema::dropIfExists('crm_notes');
        Schema::dropIfExists('interventions');
        Schema::dropIfExists('price_rules');
        Schema::dropIfExists('availability_blocks');
        Schema::dropIfExists('payments');
    }
};
