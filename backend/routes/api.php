<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\LeadController;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\PlantController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\UniversityController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\RawLeadController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\MailController;
use App\Http\Controllers\CompanySettingController;
use App\Http\Controllers\QuotationController;

Route::get('/login', function () {
    return response()->json(['message' => 'Unauthenticated.'], 401);
})->name('login');

Route::post('/login', [AuthController::class, 'login']);
Route::post('/forgot-password/send-otp', [AuthController::class, 'sendResetOtp']);
Route::post('/forgot-password/verify-otp', [AuthController::class, 'verifyResetOtp']);
Route::post('/forgot-password/reset', [AuthController::class, 'resetPasswordWithOtp']);
Route::post('/mail/send', [MailController::class, 'send']);
Route::post('/mail/inbox', [MailController::class, 'fetchInbox']);
Route::get('/raw-leads/template/{type}', [RawLeadController::class, 'downloadTemplate']);
Route::get('/company-settings', [CompanySettingController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/company-settings', [CompanySettingController::class, 'update']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::get('/user/profile', [AuthController::class, 'getProfile']);
    Route::post('/user/profile', [AuthController::class, 'updateProfile']);

    // Admin Management (Super Admin only)
    Route::get('/admin/users', [AdminUserController::class, 'index']);
    Route::get('/admin/users-list', [AdminUserController::class, 'listSimple']);
    Route::post('/admin/users', [AdminUserController::class, 'store']);
    Route::put('/admin/users/{user}', [AdminUserController::class, 'update']);
    Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy']);

    // CRM Resources (Manufacturing)
    Route::apiResource('leads', LeadController::class);
    Route::apiResource('quotations', QuotationController::class);
    Route::post('raw-leads/bulk-import', [RawLeadController::class, 'bulkImport']);
    Route::post('raw-leads/assign', [RawLeadController::class, 'assign']);
    Route::post('raw-leads/bulk-delete', [RawLeadController::class, 'bulkDestroy']);
    Route::apiResource('raw-leads', RawLeadController::class);

    // Clients, Products, Plants
    Route::apiResource('clients', ClientController::class);
    Route::delete('clients/{client}/documents/{document}', [ClientController::class, 'deleteDocument']);
    Route::get('client-applications', [ClientController::class, 'applications']);
    Route::apiResource('products', ProductController::class);
    Route::apiResource('plants', PlantController::class);

    // Backward-Compatibility Aliases
    Route::apiResource('students', ClientController::class)->parameters(['students' => 'client']);
    Route::delete('students/{client}/documents/{document}', [ClientController::class, 'deleteDocument']);
    Route::get('applications', [ClientController::class, 'applications']);
    Route::apiResource('courses', ProductController::class)->parameters(['courses' => 'product']);
    Route::apiResource('universities', PlantController::class)->parameters(['universities' => 'plant']);

    // Dashboard
    Route::get('dashboard/stats', [DashboardController::class, 'getStats']);
    Route::get('dashboard/enrollments', [DashboardController::class, 'getEnrollments']);
});
