<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations for enhanced KYC/KYB supplier verification.
     */
    public function up(): void
    {
        // 1. Enrichissement de la table kyc_requests
        if (Schema::hasTable('kyc_requests')) {
            Schema::table('kyc_requests', function (Blueprint $table) {
                if (!Schema::hasColumn('kyc_requests', 'company_name')) {
                    $table->string('company_name')->nullable()->after('entity');
                }
                if (!Schema::hasColumn('kyc_requests', 'category')) {
                    $table->string('category')->default('Hébergement')->after('type'); // 'Hébergement', 'Véhicule', 'Mixte', 'Conciergerie'
                }
                if (!Schema::hasColumn('kyc_requests', 'activity_type')) {
                    $table->string('activity_type')->nullable()->after('category');
                }
                if (!Schema::hasColumn('kyc_requests', 'city')) {
                    $table->string('city')->default('Marrakech')->after('activity_type');
                }
                if (!Schema::hasColumn('kyc_requests', 'rc_number')) {
                    $table->string('rc_number')->nullable()->after('city');
                }
                if (!Schema::hasColumn('kyc_requests', 'patente')) {
                    $table->string('patente')->nullable()->after('rc_number');
                }
                if (!Schema::hasColumn('kyc_requests', 'cin_passport')) {
                    $table->string('cin_passport')->nullable()->after('patente');
                }
                if (!Schema::hasColumn('kyc_requests', 'narsa_agreement')) {
                    $table->string('narsa_agreement')->nullable()->after('cin_passport');
                }
                if (!Schema::hasColumn('kyc_requests', 'verified_by')) {
                    $table->unsignedBigInteger('verified_by')->nullable()->after('rejection_reason');
                }
                if (!Schema::hasColumn('kyc_requests', 'verified_at')) {
                    $table->timestamp('verified_at')->nullable()->after('verified_by');
                }
                if (!Schema::hasColumn('kyc_requests', 'documents_meta')) {
                    $table->json('documents_meta')->nullable()->after('verified_at');
                }
            });
        }

        // 2. Table dédiée kyc_documents pour l'examen sécurisé des pièces
        if (!Schema::hasTable('kyc_documents')) {
            Schema::create('kyc_documents', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('kyc_request_id')->index();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('document_type'); // 'rc', 'patente', 'cin', 'narsa', 'melkia', 'classement', 'rib'
                $table->string('name'); // Nom lisible de la pièce
                $table->string('document_number')->nullable();
                $table->string('file_path')->nullable();
                $table->string('file_size')->default('1.5 Mo');
                $table->string('mime_type')->default('application/pdf');
                $table->string('status')->default('pending'); // 'pending', 'verified', 'rejected'
                $table->text('notes')->nullable();
                $table->unsignedBigInteger('verified_by')->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->timestamps();
            });
        }

        // 3. Remplissage ou mise à jour des 4 dossiers de démonstration
        if (Schema::hasTable('kyc_requests')) {
            // Dossier 1 : Auto Étoile Agadir SARL
            DB::table('kyc_requests')->updateOrInsert(
                ['reference' => 'KYB-8801'],
                [
                    'entity' => 'Auto Étoile Agadir SARL',
                    'company_name' => 'Auto Étoile Agadir SARL',
                    'type' => 'Professionnel · Location véhicules',
                    'category' => 'Véhicule',
                    'activity_type' => 'Professionnel · Location véhicules',
                    'city' => 'Agadir',
                    'rc_number' => 'RC 49102-AGD',
                    'patente' => 'PAT-AGD-49102',
                    'narsa_agreement' => 'AGR-NARSA-2024-491',
                    'doc' => 'RC 49102 + Agrément Ministère',
                    'status' => 'pending',
                    'created_at' => now()->subDays(2),
                    'updated_at' => now()->subDays(2),
                ]
            );

            // Dossier 2 : Fatima Zahra Benjelloun
            DB::table('kyc_requests')->updateOrInsert(
                ['reference' => 'KYC-8802'],
                [
                    'entity' => 'Fatima Zahra Benjelloun',
                    'company_name' => 'Dar Benjelloun Hospitality',
                    'type' => 'Particulier · Maison d\'hôtes',
                    'category' => 'Hébergement',
                    'activity_type' => 'Particulier · Maison d\'hôtes',
                    'city' => 'Casablanca',
                    'cin_passport' => 'CIN C778819',
                    'doc' => 'CIN C778819 + Arrêté Classement',
                    'status' => 'pending',
                    'created_at' => now()->subDays(3),
                    'updated_at' => now()->subDays(3),
                ]
            );

            // Dossier 3 : Karim El Mansouri
            DB::table('kyc_requests')->updateOrInsert(
                ['reference' => 'KYC-8803'],
                [
                    'entity' => 'Karim El Mansouri',
                    'company_name' => 'Riad Anour Médina',
                    'type' => 'Particulier · Superhôte Riad',
                    'category' => 'Hébergement',
                    'activity_type' => 'Particulier · Superhôte Riad',
                    'city' => 'Marrakech',
                    'cin_passport' => 'CIN M450192',
                    'doc' => 'CIN & Melkia vérifiées',
                    'status' => 'approved',
                    'verified_at' => now()->subDays(1),
                    'created_at' => now()->subDays(10),
                    'updated_at' => now()->subDays(1),
                ]
            );

            // Dossier 4 : Agadir Prestige Cars SARL
            DB::table('kyc_requests')->updateOrInsert(
                ['reference' => 'KYB-8804'],
                [
                    'entity' => 'Agadir Prestige Cars SARL',
                    'company_name' => 'Agadir Prestige Cars SARL',
                    'type' => 'Professionnel · Flotte Luxe',
                    'category' => 'Véhicule',
                    'activity_type' => 'Professionnel · Flotte Luxe',
                    'city' => 'Agadir',
                    'rc_number' => 'RC 88041-AGD',
                    'patente' => 'PAT-AGD-88041',
                    'narsa_agreement' => 'AGR-NARSA-2024-88',
                    'doc' => 'RC & Agrément 2024 NARSA',
                    'status' => 'approved',
                    'verified_at' => now()->subDays(2),
                    'created_at' => now()->subDays(15),
                    'updated_at' => now()->subDays(2),
                ]
            );
        }

        // 4. Initialiser les pièces justificatives dans kyc_documents
        if (Schema::hasTable('kyc_documents')) {
            $req1 = DB::table('kyc_requests')->where('reference', 'KYB-8801')->first();
            $req2 = DB::table('kyc_requests')->where('reference', 'KYC-8802')->first();
            $req3 = DB::table('kyc_requests')->where('reference', 'KYC-8803')->first();
            $req4 = DB::table('kyc_requests')->where('reference', 'KYB-8804')->first();

            if ($req1 && DB::table('kyc_documents')->where('kyc_request_id', $req1->id)->count() === 0) {
                DB::table('kyc_documents')->insert([
                    [
                        'kyc_request_id' => $req1->id,
                        'document_type' => 'rc',
                        'name' => 'Extrait du Registre de Commerce (Modèle J)',
                        'document_number' => 'RC 49102-AGD (Tribunal de Commerce)',
                        'file_path' => '/storage/kyc/kyb_8801_rc.pdf',
                        'file_size' => '2.1 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'pending',
                        'notes' => 'Certificat négatif et immatriculation principale au registre du commerce d\'Agadir.',
                        'created_at' => now()->subDays(2),
                        'updated_at' => now()->subDays(2),
                    ],
                    [
                        'kyc_request_id' => $req1->id,
                        'document_type' => 'narsa',
                        'name' => 'Agrément d\'Exploitation de Transport (NARSA / Ministère)',
                        'document_number' => 'AGR-MIN-2024-49102',
                        'file_path' => '/storage/kyc/kyb_8801_agrement.pdf',
                        'file_size' => '1.7 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'pending',
                        'notes' => 'Autorisation ministérielle valide pour la location de véhicules sans chauffeur.',
                        'created_at' => now()->subDays(2),
                        'updated_at' => now()->subDays(2),
                    ],
                    [
                        'kyc_request_id' => $req1->id,
                        'document_type' => 'cin',
                        'name' => 'CIN du Gérant / Représentant Légal',
                        'document_number' => 'CIN JH-882190',
                        'file_path' => '/storage/kyc/kyb_8801_cin_gerant.pdf',
                        'file_size' => '980 Ko',
                        'mime_type' => 'application/pdf',
                        'status' => 'pending',
                        'notes' => 'CNIE marocaine recto-verso en cours de validité.',
                        'created_at' => now()->subDays(2),
                        'updated_at' => now()->subDays(2),
                    ],
                ]);
            }

            if ($req2 && DB::table('kyc_documents')->where('kyc_request_id', $req2->id)->count() === 0) {
                DB::table('kyc_documents')->insert([
                    [
                        'kyc_request_id' => $req2->id,
                        'document_type' => 'cin',
                        'name' => 'Carte Nationale d\'Identité Électronique (CNIE)',
                        'document_number' => 'CIN C778819',
                        'file_path' => '/storage/kyc/kyc_8802_cin.pdf',
                        'file_size' => '850 Ko',
                        'mime_type' => 'application/pdf',
                        'status' => 'pending',
                        'notes' => 'Pièce d\'identité certifiée conforme pour particulier hôte.',
                        'created_at' => now()->subDays(3),
                        'updated_at' => now()->subDays(3),
                    ],
                    [
                        'kyc_request_id' => $req2->id,
                        'document_type' => 'classement',
                        'name' => 'Arrêté de Classement Touristique (Délégation du Tourisme)',
                        'document_number' => 'ARR-TOU-CAS-2024/77',
                        'file_path' => '/storage/kyc/kyc_8802_arrete.pdf',
                        'file_size' => '1.4 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'pending',
                        'notes' => 'Décision officielle de classement en maison d\'hôtes 2ème catégorie.',
                        'created_at' => now()->subDays(3),
                        'updated_at' => now()->subDays(3),
                    ],
                ]);
            }

            if ($req3 && DB::table('kyc_documents')->where('kyc_request_id', $req3->id)->count() === 0) {
                DB::table('kyc_documents')->insert([
                    [
                        'kyc_request_id' => $req3->id,
                        'document_type' => 'cin',
                        'name' => 'CIN Recto-Verso du Superhôte',
                        'document_number' => 'CIN M450192',
                        'file_path' => '/storage/kyc/kyc_8803_cin.pdf',
                        'file_size' => '1.1 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'verified',
                        'notes' => 'Identité vérifiée par le service conformité Tiki.',
                        'created_at' => now()->subDays(10),
                        'updated_at' => now()->subDays(1),
                    ],
                    [
                        'kyc_request_id' => $req3->id,
                        'document_type' => 'melkia',
                        'name' => 'Acte de Propriété / Melkia & Titre Foncier',
                        'document_number' => 'TF-MAR-4412/M',
                        'file_path' => '/storage/kyc/kyc_8803_melkia.pdf',
                        'file_size' => '3.2 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'verified',
                        'notes' => 'Conservation foncière de Marrakech enregistrée sans hypothèque.',
                        'created_at' => now()->subDays(10),
                        'updated_at' => now()->subDays(1),
                    ],
                ]);
            }

            if ($req4 && DB::table('kyc_documents')->where('kyc_request_id', $req4->id)->count() === 0) {
                DB::table('kyc_documents')->insert([
                    [
                        'kyc_request_id' => $req4->id,
                        'document_type' => 'rc',
                        'name' => 'Registre du Commerce & Statuts',
                        'document_number' => 'RC 88041-AGD',
                        'file_path' => '/storage/kyc/kyb_8804_rc.pdf',
                        'file_size' => '2.4 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'verified',
                        'notes' => 'Registre de commerce certifié à jour.',
                        'created_at' => now()->subDays(15),
                        'updated_at' => now()->subDays(2),
                    ],
                    [
                        'kyc_request_id' => $req4->id,
                        'document_type' => 'narsa',
                        'name' => 'Agrément Ministériel Flotte Luxe (NARSA 2024)',
                        'document_number' => 'AGR-NARSA-2024-88',
                        'file_path' => '/storage/kyc/kyb_8804_agrement.pdf',
                        'file_size' => '1.9 Mo',
                        'mime_type' => 'application/pdf',
                        'status' => 'verified',
                        'notes' => 'Agrément vérifié auprès de l\'Agence Nationale de la Sécurité Routière.',
                        'created_at' => now()->subDays(15),
                        'updated_at' => now()->subDays(2),
                    ],
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kyc_documents');
    }
};
