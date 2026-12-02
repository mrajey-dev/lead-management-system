<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class University extends Model
{
    protected $table = 'plants';
    protected $guarded = [];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
