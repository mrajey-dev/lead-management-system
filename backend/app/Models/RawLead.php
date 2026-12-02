<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RawLead extends Model
{
    protected $fillable = [
        'user_id',
        'assigned_to',
        'lead_id',
        'name',
        'contact_person',
        'email',
        'phone',
        'source',
        'trade_type',
        'transport_mode',
        'shipment_mode',
        'container_type',
        'origin_country',
        'origin_port',
        'destination_country',
        'destination_port',
        'incoterms',
        'commodity',
        'hs_code',
        'weight_kg',
        'volume_cbm',
        'packages',
        'cargo_type',
        'expected_date',
        'status',
        'dateAdded',
        'assigned_at',
        'notes',
    ];

    protected $casts = [
        'assigned_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function assignedUser()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }
}
