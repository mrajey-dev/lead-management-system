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
        $addLogisticsColumns = function (Blueprint $table, string $tableName) {
            $cols = [
                'contact_person' => fn() => $table->string('contact_person', 120)->nullable(),
                'trade_type' => fn() => $table->string('trade_type', 40)->nullable(),
                'transport_mode' => fn() => $table->string('transport_mode', 40)->nullable(),
                'shipment_mode' => fn() => $table->string('shipment_mode', 40)->nullable(),
                'container_type' => fn() => $table->string('container_type', 60)->nullable(),
                'origin_country' => fn() => $table->string('origin_country', 100)->nullable(),
                'origin_port' => fn() => $table->string('origin_port', 120)->nullable(),
                'destination_country' => fn() => $table->string('destination_country', 100)->nullable(),
                'destination_port' => fn() => $table->string('destination_port', 120)->nullable(),
                'incoterms' => fn() => $table->string('incoterms', 30)->nullable(),
                'commodity' => fn() => $table->string('commodity', 255)->nullable(),
                'hs_code' => fn() => $table->string('hs_code', 50)->nullable(),
                'weight_kg' => fn() => $table->string('weight_kg', 60)->nullable(),
                'volume_cbm' => fn() => $table->string('volume_cbm', 60)->nullable(),
                'packages' => fn() => $table->string('packages', 60)->nullable(),
                'cargo_type' => fn() => $table->string('cargo_type', 60)->nullable(),
                'expected_date' => fn() => $table->string('expected_date', 40)->nullable(),
            ];

            foreach ($cols as $name => $define) {
                if (!Schema::hasColumn($tableName, $name)) {
                    $define();
                }
            }
        };

        foreach (['raw_leads', 'leads'] as $tbl) {
            if (Schema::hasTable($tbl)) {
                Schema::table($tbl, function (Blueprint $table) use ($addLogisticsColumns, $tbl) {
                    $addLogisticsColumns($table, $tbl);
                });
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $cols = [
            'contact_person',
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
        ];

        foreach (['raw_leads', 'leads'] as $tbl) {
            if (Schema::hasTable($tbl)) {
                Schema::table($tbl, function (Blueprint $table) use ($cols, $tbl) {
                    foreach ($cols as $col) {
                        if (Schema::hasColumn($tbl, $col)) {
                            $table->dropColumn($col);
                        }
                    }
                });
            }
        }
    }
};
