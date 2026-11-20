<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Exécute tous les seeders du projet Tiki.ma
     */
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            PropertySeeder::class,
            DemoPropertiesSeeder::class,
            CarSeeder::class,
            ServiceSeeder::class,
            ReviewSeeder::class,
            MessageSeeder::class,
            ComprehensiveDashboardsSeeder::class,
        ]);
    }
}
