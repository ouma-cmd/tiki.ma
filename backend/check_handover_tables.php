<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

echo "COLUMNS IN vehicle_handovers:\n";
try {
    $cols1 = Schema::getColumnListing('vehicle_handovers');
    echo implode(', ', $cols1) . "\n";
    $sample1 = DB::table('vehicle_handovers')->take(2)->get();
    print_r($sample1);
} catch (\Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
}

echo "\nCOLUMNS IN vehicle_inspections:\n";
try {
    $cols2 = Schema::getColumnListing('vehicle_inspections');
    echo implode(', ', $cols2) . "\n";
    $sample2 = DB::table('vehicle_inspections')->take(2)->get();
    print_r($sample2);
} catch (\Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
