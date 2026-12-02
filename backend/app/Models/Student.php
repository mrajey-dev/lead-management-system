<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    protected $table = 'clients';
    protected $guarded = [];
    protected $with = ['documents'];

    public function documents()
    {
        return $this->hasMany(ClientDocument::class, 'client_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
