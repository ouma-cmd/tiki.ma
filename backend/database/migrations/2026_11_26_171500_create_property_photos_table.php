<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('property_photos')) {
            Schema::create('property_photos', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('property_id')->index();
                $table->text('url');
                $table->string('label')->nullable();
                $table->boolean('is_cover')->default(false)->index();
                $table->integer('sort_order')->default(0);
                $table->string('file_path')->nullable();
                $table->timestamps();

                $table->foreign('property_id')->references('id')->on('properties')->onDelete('cascade');
            });
        }

        // Migration / seeding initial des photos existantes depuis properties.image et properties.gallery
        try {
            $properties = DB::table('properties')->select('id', 'name', 'title', 'image', 'gallery')->get();
            $now = now();

            foreach ($properties as $prop) {
                $hasPhotos = DB::table('property_photos')->where('property_id', $prop->id)->exists();
                if ($hasPhotos) {
                    continue;
                }

                $coverUrl = $prop->image;
                $gallery = [];
                if (!empty($prop->gallery)) {
                    $decoded = is_string($prop->gallery) ? json_decode($prop->gallery, true) : $prop->gallery;
                    if (is_array($decoded)) {
                        $gallery = $decoded;
                    }
                }

                $order = 0;
                $insertedCover = false;

                if (!empty($coverUrl)) {
                    DB::table('property_photos')->insert([
                        'property_id' => $prop->id,
                        'url' => $coverUrl,
                        'label' => 'Couverture principale',
                        'is_cover' => true,
                        'sort_order' => $order++,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                    $insertedCover = true;
                }

                foreach ($gallery as $gUrl) {
                    if (empty($gUrl) || $gUrl === $coverUrl) {
                        continue;
                    }
                    DB::table('property_photos')->insert([
                        'property_id' => $prop->id,
                        'url' => $gUrl,
                        'label' => 'Photo ' . ($order + 1),
                        'is_cover' => !$insertedCover && $order === 0,
                        'sort_order' => $order++,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }
        } catch (\Throwable $e) {
            // Log or ignore if properties table is empty or error
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('property_photos');
    }
};
