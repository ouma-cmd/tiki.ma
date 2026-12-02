<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KycRequest extends Model
{
    use HasFactory;

    protected $table = 'kyc_requests';

    protected $fillable = [
        'user_id',
        'reference',
        'entity',
        'company_name',
        'type',
        'category',
        'activity_type',
        'city',
        'rc_number',
        'patente',
        'cin_passport',
        'narsa_agreement',
        'doc',
        'status',
        'rejection_reason',
        'verified_by',
        'verified_at',
        'documents_meta',
    ];

    protected $casts = [
        'verified_at' => 'datetime',
        'documents_meta' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function verifiedBy()
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function documents()
    {
        return $this->hasMany(KycDocument::class, 'kyc_request_id');
    }
}
