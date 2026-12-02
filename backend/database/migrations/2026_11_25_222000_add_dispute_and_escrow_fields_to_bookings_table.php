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
        Schema::table('bookings', function (Blueprint $table) {
            if (!Schema::hasColumn('bookings', 'dispute_status')) {
                $table->string('dispute_status')->nullable()->after('status');
            }
            if (!Schema::hasColumn('bookings', 'dispute_reason')) {
                $table->text('dispute_reason')->nullable()->after('dispute_status');
            }
            if (!Schema::hasColumn('bookings', 'dispute_resolution')) {
                $table->string('dispute_resolution')->nullable()->after('dispute_reason');
            }
            if (!Schema::hasColumn('bookings', 'dispute_refund_amount')) {
                $table->decimal('dispute_refund_amount', 10, 2)->nullable()->after('dispute_resolution');
            }
            if (!Schema::hasColumn('bookings', 'dispute_payout_amount')) {
                $table->decimal('dispute_payout_amount', 10, 2)->nullable()->after('dispute_refund_amount');
            }
            if (!Schema::hasColumn('bookings', 'disputed_at')) {
                $table->timestamp('disputed_at')->nullable()->after('dispute_payout_amount');
            }
            if (!Schema::hasColumn('bookings', 'resolved_at')) {
                $table->timestamp('resolved_at')->nullable()->after('disputed_at');
            }
            if (!Schema::hasColumn('bookings', 'resolved_by')) {
                $table->unsignedBigInteger('resolved_by')->nullable()->after('resolved_at');
            }
            if (!Schema::hasColumn('bookings', 'cmi_transaction_id')) {
                $table->string('cmi_transaction_id')->nullable()->after('resolved_by');
            }
            if (!Schema::hasColumn('bookings', 'escrow_status')) {
                $table->string('escrow_status')->default('held')->after('cmi_transaction_id');
            }
        });

        // Initialiser le litige ouvert sur le dossier #TK-8910 pour la médiation Tiki Guard
        DB::table('bookings')->where('id', 8910)->orWhere('reference', '#TK-8910')->update([
            'status' => 'dispute',
            'dispute_status' => 'open',
            'dispute_reason' => 'Climatisation centrale en panne durant les premières 24h. Constat d\'huissier transmis par l\'hôte confirmant la réparation rapide le lendemain.',
            'disputed_at' => now()->subHours(14),
            'escrow_status' => 'disputed',
            'cmi_transaction_id' => 'CMI-AUTH-8910-TK',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $cols = [
                'dispute_status',
                'dispute_reason',
                'dispute_resolution',
                'dispute_refund_amount',
                'dispute_payout_amount',
                'disputed_at',
                'resolved_at',
                'resolved_by',
                'cmi_transaction_id',
                'escrow_status',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('bookings', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
