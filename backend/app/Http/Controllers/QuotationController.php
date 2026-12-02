<?php

namespace App\Http\Controllers;

use App\Models\Lead;
use App\Models\Quotation;
use Illuminate\Http\Request;

class QuotationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Quotation::with('user:id,name,username')->orderBy('id', 'desc');

        if ($request->filled('lead_id')) {
            $lead = Lead::findOrFail($request->lead_id);
            if ($user && !$user->isSuperAdmin() && $lead->user_id != $user->id) {
                return response()->json(['message' => 'Unauthorized to view quotations for this lead.'], 403);
            }
            $query->where('lead_id', $lead->id);
        } elseif ($user && !$user->isSuperAdmin()) {
            $query->where('user_id', $user->id);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'lead_id' => 'required|integer|exists:leads,id',
            'quote_number' => 'nullable|string|max:60',
            'quote_date' => 'required|date',
            'valid_until' => 'nullable|date',
            'client_name' => 'required|string|max:255',
            'client_email' => 'nullable|string|max:255',
            'client_phone' => 'nullable|string|max:100',
            'client_address' => 'nullable|string|max:500',
            'subject' => 'nullable|string|max:255',
            'company_details' => 'nullable|array',
            'items' => 'required|array|min:1',
            'items.*.description' => 'required|string|max:500',
            'items.*.hsn' => 'nullable|string|max:50',
            'items.*.qty' => 'required|numeric|min:0.01',
            'items.*.unit' => 'nullable|string|max:30',
            'items.*.rate' => 'required|numeric|min:0',
            'items.*.discount' => 'nullable|numeric|min:0|max:100',
            'items.*.amount' => 'required|numeric|min:0',
            'subtotal' => 'required|numeric|min:0',
            'discount_percent' => 'nullable|numeric|min:0|max:100',
            'discount_amount' => 'nullable|numeric|min:0',
            'tax_percent' => 'required|numeric|min:0|max:100',
            'gst_type' => 'nullable|string|in:intrastate,interstate,export',
            'tax_amount' => 'required|numeric|min:0',
            'grand_total' => 'required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
            'payment_terms' => 'nullable|string',
            'delivery_terms' => 'nullable|string',
            'payment_details' => 'nullable|array',
            'notes' => 'nullable|string',
            'status' => 'nullable|string|max:40',
        ]);

        $user = $request->user();
        $lead = Lead::findOrFail($validated['lead_id']);

        if ($user && !$user->isSuperAdmin() && $lead->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to create quotation for this lead.'], 403);
        }

        if (empty($validated['quote_number'])) {
            $nextId = (Quotation::max('id') ?? 0) + 1;
            $validated['quote_number'] = 'QT-' . date('Y') . '-' . str_pad((string) $nextId, 4, '0', STR_PAD_LEFT);
        } else {
            // Ensure uniqueness if custom/auto quote_number collides
            if (Quotation::where('quote_number', $validated['quote_number'])->exists()) {
                $validated['quote_number'] = $validated['quote_number'] . '-' . substr((string) time(), -3);
            }
        }

        $validated['user_id'] = $user ? $user->id : $lead->user_id;
        $validated['currency'] = $validated['currency'] ?? 'INR';
        $validated['status'] = $validated['status'] ?? 'Draft';

        $quotation = Quotation::create($validated);

        // Log quotation creation to the Lead's notes timeline
        $notes = [];
        if (!empty($lead->notes)) {
            $decoded = is_array($lead->notes) ? $lead->notes : json_decode($lead->notes, true);
            if (is_array($decoded)) {
                $notes = $decoded;
            }
        }
        $currencySymbol = $quotation->currency === 'USD' ? '$' : 'Rs. ';
        $notes[] = [
            'id' => (string) (time() . '_qt_' . $quotation->id),
            'text' => "Created Quotation {$quotation->quote_number} for {$quotation->client_name} — Grand Total: {$currencySymbol}" . number_format((float) $quotation->grand_total, 2),
            'author' => $user ? ($user->name ?: $user->username) : 'Admin',
            'time' => date('M j, g:i A'),
        ];
        $lead->update(['notes' => json_encode($notes)]);

        return response()->json($quotation->load('user:id,name,username'), 201);
    }

    public function show(Request $request, Quotation $quotation)
    {
        $user = $request->user();
        $lead = $quotation->lead;
        if ($user && !$user->isSuperAdmin() && $lead && $lead->user_id != $user->id && $quotation->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to view this quotation.'], 403);
        }

        return response()->json($quotation->load('user:id,name,username'));
    }

    public function update(Request $request, Quotation $quotation)
    {
        $user = $request->user();
        $lead = $quotation->lead;
        if ($user && !$user->isSuperAdmin() && $lead && $lead->user_id != $user->id && $quotation->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to update this quotation.'], 403);
        }

        $validated = $request->validate([
            'quote_date' => 'sometimes|required|date',
            'valid_until' => 'nullable|date',
            'client_name' => 'sometimes|required|string|max:255',
            'client_email' => 'nullable|string|max:255',
            'client_phone' => 'nullable|string|max:100',
            'client_address' => 'nullable|string|max:500',
            'subject' => 'nullable|string|max:255',
            'company_details' => 'nullable|array',
            'items' => 'sometimes|required|array|min:1',
            'subtotal' => 'sometimes|required|numeric|min:0',
            'discount_percent' => 'nullable|numeric|min:0|max:100',
            'discount_amount' => 'nullable|numeric|min:0',
            'tax_percent' => 'sometimes|required|numeric|min:0|max:100',
            'gst_type' => 'nullable|string|in:intrastate,interstate,export',
            'tax_amount' => 'sometimes|required|numeric|min:0',
            'grand_total' => 'sometimes|required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
            'payment_terms' => 'nullable|string',
            'delivery_terms' => 'nullable|string',
            'payment_details' => 'nullable|array',
            'notes' => 'nullable|string',
            'status' => 'nullable|string|max:40',
        ]);

        $quotation->update($validated);
        return response()->json($quotation->load('user:id,name,username'));
    }

    public function destroy(Request $request, Quotation $quotation)
    {
        $user = $request->user();
        $lead = $quotation->lead;
        if ($user && !$user->isSuperAdmin() && $lead && $lead->user_id != $user->id && $quotation->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to delete this quotation.'], 403);
        }

        $quotation->delete();
        return response()->json(['message' => 'Quotation deleted']);
    }
}
