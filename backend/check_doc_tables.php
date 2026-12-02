<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo "Table: bookings\n";
print_r(Schema::getColumnListing('bookings'));

$sample = DB::table('bookings')->whereNotNull('car_id')->orWhere('item_type', 'car')->first();
echo "Sample car booking:\n";
print_r($sample);
