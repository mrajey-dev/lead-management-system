<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Quotation extends Model
{
    protected $fillable = [
        'lead_id',
        'user_id',
        'quote_number',
        'quote_date',
        'valid_until',
        'client_name',
        'client_email',
        'client_phone',
        'client_address',
        'subject',
        'company_details',
        'items',
        'subtotal',
        'discount_percent',
        'discount_amount',
        'tax_percent',
        'gst_type',
        'tax_amount',
        'grand_total',
        'currency',
        'payment_terms',
        'delivery_terms',
        'payment_details',
        'notes',
        'status',
    ];

    protected $casts = [
        'company_details' => 'array',
        'items' => 'array',
        'payment_details' => 'array',
        'subtotal' => 'float',
        'discount_percent' => 'float',
        'discount_amount' => 'float',
        'tax_percent' => 'float',
        'tax_amount' => 'float',
        'grand_total' => 'float',
    ];

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
