<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CompanySettingController extends Controller
{
    private function defaultResponse(): array
    {
        return [
            'company_name' => 'SHRI DATTA',
            'company_subtitle' => 'INDUSTRIES',
            'company_logo' => null,
            'company_address' => '',
            'company_phone' => '',
            'company_email' => '',
            'company_gstin' => '',
            'company_website' => '',
            'bank_name' => '',
            'bank_account_name' => '',
            'bank_account_number' => '',
            'bank_ifsc' => '',
            'upi_id' => '',
            'payment_qr_image' => null,
        ];
    }

    public function show()
    {
        $defaults = $this->defaultResponse();

        if (!Schema::hasTable('company_settings')) {
            return response()->json($defaults);
        }

        $setting = DB::table('company_settings')->first();

        if (!$setting) {
            return response()->json($defaults);
        }

        return response()->json([
            'company_name' => $setting->company_name ?? '',
            'company_subtitle' => $setting->company_subtitle ?? '',
            'company_logo' => $setting->company_logo ?? null,
            'company_address' => $setting->company_address ?? '',
            'company_phone' => $setting->company_phone ?? '',
            'company_email' => $setting->company_email ?? '',
            'company_gstin' => $setting->company_gstin ?? '',
            'company_website' => $setting->company_website ?? '',
            'bank_name' => $setting->bank_name ?? '',
            'bank_account_name' => $setting->bank_account_name ?? '',
            'bank_account_number' => $setting->bank_account_number ?? '',
            'bank_ifsc' => $setting->bank_ifsc ?? '',
            'upi_id' => $setting->upi_id ?? '',
            'payment_qr_image' => $setting->payment_qr_image ?? null,
        ]);
    }

    public function update(Request $request)
    {
        $user = $request->user();
        if (!$user || !$user->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized. Super Admin access required.'], 403);
        }

        $validated = $request->validate([
            'company_name' => 'nullable|string|max:120',
            'company_subtitle' => 'nullable|string|max:120',
            'company_logo' => 'nullable|string',
            'company_address' => 'nullable|string|max:500',
            'company_phone' => 'nullable|string|max:60',
            'company_email' => 'nullable|string|max:120',
            'company_gstin' => 'nullable|string|max:40',
            'company_website' => 'nullable|string|max:120',
            'bank_name' => 'nullable|string|max:120',
            'bank_account_name' => 'nullable|string|max:120',
            'bank_account_number' => 'nullable|string|max:60',
            'bank_ifsc' => 'nullable|string|max:30',
            'upi_id' => 'nullable|string|max:120',
            'payment_qr_image' => 'nullable|string',
        ]);

        if (!Schema::hasTable('company_settings')) {
            return response()->json(['message' => 'Company settings table is not migrated yet.'], 500);
        }

        $payload = [
            'company_name' => isset($validated['company_name']) ? trim($validated['company_name']) : null,
            'company_subtitle' => isset($validated['company_subtitle']) ? trim($validated['company_subtitle']) : null,
            'updated_at' => now(),
        ];

        $optionalCols = [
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
        ];

        foreach ($optionalCols as $col) {
            if ($request->has($col) && Schema::hasColumn('company_settings', $col)) {
                $payload[$col] = isset($validated[$col]) ? trim($validated[$col]) : null;
            }
        }

        if ($request->has('company_logo')) {
            $payload['company_logo'] = $validated['company_logo'];
        }
        if ($request->has('payment_qr_image') && Schema::hasColumn('company_settings', 'payment_qr_image')) {
            $payload['payment_qr_image'] = $validated['payment_qr_image'];
        }

        $existing = DB::table('company_settings')->first();
        if ($existing) {
            DB::table('company_settings')->where('id', $existing->id)->update($payload);
        } else {
            $payload['created_at'] = now();
            DB::table('company_settings')->insert($payload);
        }

        return $this->show();
    }
}
