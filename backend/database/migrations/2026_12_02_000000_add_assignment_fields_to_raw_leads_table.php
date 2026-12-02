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
        if (!Schema::hasTable('raw_leads')) {
            return;
        }

        Schema::table('raw_leads', function (Blueprint $table) {
            if (!Schema::hasColumn('raw_leads', 'assigned_to')) {
                $table->unsignedBigInteger('assigned_to')->nullable()->after('user_id');
                $table->foreign('assigned_to')->references('id')->on('users')->nullOnDelete();
            }

            if (!Schema::hasColumn('raw_leads', 'lead_id')) {
                $table->unsignedBigInteger('lead_id')->nullable()->after('assigned_to');
                $table->foreign('lead_id')->references('id')->on('leads')->nullOnDelete();
            }

            if (!Schema::hasColumn('raw_leads', 'assigned_at')) {
                $table->timestamp('assigned_at')->nullable()->after('dateAdded');
            }

            if (Schema::hasColumn('raw_leads', 'notes')) {
                $table->text('notes')->nullable()->change();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasTable('raw_leads')) {
            return;
        }

        Schema::table('raw_leads', function (Blueprint $table) {
            if (Schema::hasColumn('raw_leads', 'lead_id')) {
                $table->dropForeign(['lead_id']);
                $table->dropColumn('lead_id');
            }

            if (Schema::hasColumn('raw_leads', 'assigned_to')) {
                $table->dropForeign(['assigned_to']);
                $table->dropColumn('assigned_to');
            }

            if (Schema::hasColumn('raw_leads', 'assigned_at')) {
                $table->dropColumn('assigned_at');
            }
        });
    }
};
