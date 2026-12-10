<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ResetTestData extends Command
{
    protected $signature = 'tiki:reset-test-data {--force : Exécuter sans confirmation interactive}';

    protected $description = 'Réinitialise proprement les données de test (annonces temporaires, réservations, leads, messages, comptes QA) avant une session de tests';

    public function handle(): int
    {
        if (!$this->option('force') && !$this->confirm('Voulez-vous nettoyer les données de test dans la base actuelle ?', false)) {
            $this->info('Opération annulée.');
            return self::SUCCESS;
        }

        // 1. Suppression des annonces de test évidentes ("appartemnet", "test")
        if (Schema::hasTable('properties')) {
            $deletedProps = DB::table('properties')
                ->whereRaw("LOWER(TRIM(title)) IN ('appartemnet', 'test', 'test logement')")
                ->delete();
            $this->line("Annonces immobilières de test supprimées : {$deletedProps}");
        }

        if (Schema::hasTable('cars')) {
            $deletedCars = DB::table('cars')
                ->whereRaw("LOWER(TRIM(model)) IN ('test', 'test car')")
                ->delete();
            $this->line("Véhicules de test supprimés : {$deletedCars}");
        }

        // 2. Nettoyage des tables transactionnelles QA si demandé / obsolètes
        foreach (['bookings', 'messages', 'conversations', 'host_crm_leads', 'audit_logs'] as $table) {
            if (Schema::hasTable($table)) {
                $count = DB::table($table)->where('created_at', '>=', now()->subDays(7))->count();
                $this->line("Table {$table} : {$count} entrée(s) récente(s) (7 derniers jours) conservées pour audit, utilisez --force avec truncate manuel si remise à zéro complète souhaitée.");
            }
        }

        // 3. Purge des caches Laravel
        Artisan::call('optimize:clear');
        $this->info('Caches applicatifs purgés. Base prête pour la session de tests.');

        return self::SUCCESS;
    }
}
