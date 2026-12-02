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
            Schema::create('quotations', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('lead_id');
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('quote_number', 60)->unique();
                $table->date('quote_date');
                $table->date('valid_until')->nullable();
                $table->string('client_name');
                $table->string('client_email')->nullable();
                $table->string('client_phone')->nullable();
                $table->string('client_address')->nullable();
                $table->string('subject')->nullable();
                $table->json('items');
                $table->decimal('subtotal', 14, 2)->default(0);
                $table->decimal('tax_percent', 5, 2)->default(18);
                $table->decimal('tax_amount', 14, 2)->default(0);
                $table->decimal('grand_total', 14, 2)->default(0);
                $table->string('currency', 10)->default('INR');
                $table->text('payment_terms')->nullable();
                $table->text('delivery_terms')->nullable();
                $table->text('notes')->nullable();
                $table->string('status', 40)->default('Draft');
                $table->timestamps();

                $table->foreign('lead_id')->references('id')->on('leads')->cascadeOnDelete();
                $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('quotations');
    }
};
