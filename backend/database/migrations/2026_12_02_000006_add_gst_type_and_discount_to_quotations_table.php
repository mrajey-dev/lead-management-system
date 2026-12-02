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
            if (!Schema::hasColumn('quotations', 'discount_percent')) {
                $table->decimal('discount_percent', 5, 2)->default(0)->after('subtotal');
            }
            if (!Schema::hasColumn('quotations', 'discount_amount')) {
                $table->decimal('discount_amount', 14, 2)->default(0)->after('discount_percent');
            }
            if (!Schema::hasColumn('quotations', 'gst_type')) {
                $table->string('gst_type', 30)->default('intrastate')->after('tax_percent');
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
            foreach (['discount_percent', 'discount_amount', 'gst_type'] as $col) {
                if (Schema::hasColumn('quotations', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
