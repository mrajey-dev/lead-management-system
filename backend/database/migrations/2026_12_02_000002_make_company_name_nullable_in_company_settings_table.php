<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('company_settings') && Schema::hasColumn('company_settings', 'company_name')) {
            Schema::table('company_settings', function (Blueprint $table) {
                $table->string('company_name', 120)->nullable()->default('SHRI DATTA')->change();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('company_settings') && Schema::hasColumn('company_settings', 'company_name')) {
            Schema::table('company_settings', function (Blueprint $table) {
                $table->string('company_name', 120)->nullable(false)->default('SHRI DATTA')->change();
            });
        }
    }
};
