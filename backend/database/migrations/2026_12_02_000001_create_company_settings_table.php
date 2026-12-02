<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('company_settings')) {
            Schema::create('company_settings', function (Blueprint $table) {
                $table->id();
                $table->string('company_name', 120)->default('SHRI DATTA');
                $table->string('company_subtitle', 120)->nullable()->default('INDUSTRIES');
                $table->longText('company_logo')->nullable();
                $table->timestamps();
            });

            DB::table('company_settings')->insert([
                'company_name' => 'SHRI DATTA',
                'company_subtitle' => 'INDUSTRIES',
                'company_logo' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('company_settings');
    }
};
