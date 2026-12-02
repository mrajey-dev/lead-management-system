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
        if (!Schema::hasTable('quotations')) {
            return;
        }

        Schema::table('quotations', function (Blueprint $table) {
            if (!Schema::hasColumn('quotations', 'company_details')) {
                $table->json('company_details')->nullable()->after('subject');
            }
            if (!Schema::hasColumn('quotations', 'payment_details')) {
                $table->json('payment_details')->nullable()->after('delivery_terms');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('quotations')) {
            return;
        }

        Schema::table('quotations', function (Blueprint $table) {
            if (Schema::hasColumn('quotations', 'company_details')) {
                $table->dropColumn('company_details');
            }
            if (Schema::hasColumn('quotations', 'payment_details')) {
                $table->dropColumn('payment_details');
            }
        });
    }
};
