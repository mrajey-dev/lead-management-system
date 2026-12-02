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
        if (!Schema::hasTable('company_settings')) {
            return;
        }

        Schema::table('company_settings', function (Blueprint $table) {
            if (!Schema::hasColumn('company_settings', 'company_address')) {
                $table->text('company_address')->nullable()->after('company_logo');
            }
            if (!Schema::hasColumn('company_settings', 'company_phone')) {
                $table->string('company_phone', 60)->nullable()->after('company_address');
            }
            if (!Schema::hasColumn('company_settings', 'company_email')) {
                $table->string('company_email', 120)->nullable()->after('company_phone');
            }
            if (!Schema::hasColumn('company_settings', 'company_gstin')) {
                $table->string('company_gstin', 40)->nullable()->after('company_email');
            }
            if (!Schema::hasColumn('company_settings', 'company_website')) {
                $table->string('company_website', 120)->nullable()->after('company_gstin');
            }
            if (!Schema::hasColumn('company_settings', 'bank_name')) {
                $table->string('bank_name', 120)->nullable()->after('company_website');
            }
            if (!Schema::hasColumn('company_settings', 'bank_account_name')) {
                $table->string('bank_account_name', 120)->nullable()->after('bank_name');
            }
            if (!Schema::hasColumn('company_settings', 'bank_account_number')) {
                $table->string('bank_account_number', 60)->nullable()->after('bank_account_name');
            }
            if (!Schema::hasColumn('company_settings', 'bank_ifsc')) {
                $table->string('bank_ifsc', 30)->nullable()->after('bank_account_number');
            }
            if (!Schema::hasColumn('company_settings', 'upi_id')) {
                $table->string('upi_id', 120)->nullable()->after('bank_ifsc');
            }
            if (!Schema::hasColumn('company_settings', 'payment_qr_image')) {
                $table->longText('payment_qr_image')->nullable()->after('upi_id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('company_settings')) {
            return;
        }

        Schema::table('company_settings', function (Blueprint $table) {
            $cols = [
                'company_address',
                'company_phone',
                'company_email',
                'company_gstin',
                'company_website',
                'bank_name',
                'bank_account_name',
                'bank_account_number',
                'bank_ifsc',
                'upi_id',
                'payment_qr_image',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('company_settings', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
