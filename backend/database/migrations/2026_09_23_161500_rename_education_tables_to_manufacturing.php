<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Rename student_documents -> client_documents
        if (Schema::hasTable('student_documents') && !Schema::hasTable('client_documents')) {
            try {
                DB::statement("ALTER TABLE student_documents DROP FOREIGN KEY student_documents_student_id_foreign");
            } catch (\Exception $e) {}

            try {
                DB::statement("ALTER TABLE student_documents CHANGE student_id client_id BIGINT UNSIGNED NOT NULL");
            } catch (\Exception $e) {}

            Schema::rename('student_documents', 'client_documents');

            try {
                DB::statement("ALTER TABLE client_documents ADD CONSTRAINT client_documents_client_id_foreign FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE");
            } catch (\Exception $e) {}
        }

        // 2. Rename students -> clients
        if (Schema::hasTable('students') && !Schema::hasTable('clients')) {
            Schema::rename('students', 'clients');
        }

        // 3. Rename courses -> products
        if (Schema::hasTable('courses') && !Schema::hasTable('products')) {
            Schema::rename('courses', 'products');
        }

        // 4. Rename universities -> plants
        if (Schema::hasTable('universities') && !Schema::hasTable('plants')) {
            Schema::rename('universities', 'plants');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('client_documents') && !Schema::hasTable('student_documents')) {
            try {
                DB::statement("ALTER TABLE client_documents DROP FOREIGN KEY client_documents_client_id_foreign");
            } catch (\Exception $e) {}

            try {
                DB::statement("ALTER TABLE client_documents CHANGE client_id student_id BIGINT UNSIGNED NOT NULL");
            } catch (\Exception $e) {}

            Schema::rename('client_documents', 'student_documents');

            try {
                DB::statement("ALTER TABLE student_documents ADD CONSTRAINT student_documents_student_id_foreign FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE");
            } catch (\Exception $e) {}
        }

        if (Schema::hasTable('clients') && !Schema::hasTable('students')) {
            Schema::rename('clients', 'students');
        }

        if (Schema::hasTable('products') && !Schema::hasTable('courses')) {
            Schema::rename('products', 'courses');
        }

        if (Schema::hasTable('plants') && !Schema::hasTable('universities')) {
            Schema::rename('plants', 'universities');
        }
    }
};
