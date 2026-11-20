<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\Schema;

if (Schema::hasTable('vehicle_handovers')) {
    echo "Columns in vehicle_handovers:\n";
    echo implode(", ", Schema::getColumnListing('vehicle_handovers')) . "\n\n";
}
