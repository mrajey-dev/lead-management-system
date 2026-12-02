<?php

namespace App\Http\Controllers;

use App\Models\Lead;
use App\Models\RawLead;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class RawLeadController extends Controller
{
    private const LOGISTICS_FIELDS = [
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

    private function hasAssignmentColumns(): array
    {
        return [
            'assigned_to' => Schema::hasColumn('raw_leads', 'assigned_to'),
            'lead_id' => Schema::hasColumn('raw_leads', 'lead_id'),
            'assigned_at' => Schema::hasColumn('raw_leads', 'assigned_at'),
        ];
    }

    private function eagerRelations(array $cols): array
    {
        $relations = ['user:id,name,username,role'];
        if ($cols['assigned_to']) {
            $relations[] = 'assignedUser:id,name,username,role';
        }
        return $relations;
    }

    private function filterExistingColumns(string $table, array $data): array
    {
        $filtered = [];
        foreach ($data as $key => $val) {
            if (!in_array($key, self::LOGISTICS_FIELDS, true) || Schema::hasColumn($table, $key)) {
                $filtered[$key] = $val;
            }
        }
        return $filtered;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $cols = $this->hasAssignmentColumns();

        $query = RawLead::with($this->eagerRelations($cols))->orderBy('id', 'desc');

        if ($user) {
            if (!$user->isSuperAdmin()) {
                $query->where(function ($q) use ($user, $cols) {
                    $q->where('user_id', $user->id);
                    if ($cols['assigned_to']) {
                        $q->orWhere('assigned_to', $user->id);
                    }
                });
            } else {
                if ($request->filled('user_id')) {
                    $targetId = $request->user_id;
                    $query->where(function ($q) use ($targetId, $cols) {
                        $q->where('user_id', $targetId);
                        if ($cols['assigned_to']) {
                            $q->orWhere('assigned_to', $targetId);
                        }
                    });
                }
                if ($request->filled('assigned_to') && $cols['assigned_to']) {
                    $query->where('assigned_to', $request->assigned_to);
                }
            }
        }

        if ($request->filled('status')) {
            $status = $request->status;
            if ($status === 'Unassigned') {
                $query->where(function ($q) {
                    $q->whereNull('status')
                        ->orWhere('status', '!=', 'Assigned');
                });
            } else {
                $query->where('status', $status);
            }
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'contact_person' => 'nullable|string|max:120',
            'email' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:100',
            'source' => 'nullable|string|max:255',
            'trade_type' => 'nullable|string|max:40',
            'transport_mode' => 'nullable|string|max:40',
            'shipment_mode' => 'nullable|string|max:40',
            'container_type' => 'nullable|string|max:60',
            'origin_country' => 'nullable|string|max:100',
            'origin_port' => 'nullable|string|max:120',
            'destination_country' => 'nullable|string|max:100',
            'destination_port' => 'nullable|string|max:120',
            'incoterms' => 'nullable|string|max:30',
            'commodity' => 'nullable|string|max:255',
            'hs_code' => 'nullable|string|max:50',
            'weight_kg' => 'nullable|string|max:60',
            'volume_cbm' => 'nullable|string|max:60',
            'packages' => 'nullable|string|max:60',
            'cargo_type' => 'nullable|string|max:60',
            'expected_date' => 'nullable|string|max:40',
            'status' => 'nullable|string|max:100',
            'dateAdded' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ]);

        $user = $request->user();
        if ($user) {
            $validated['user_id'] = $user->id;
        }

        $validated['status'] = !empty($validated['status']) ? $validated['status'] : 'Unassigned';
        $validated['dateAdded'] = !empty($validated['dateAdded']) ? $validated['dateAdded'] : date('Y-m-d');
        $validated['phone'] = !empty($validated['phone']) ? $validated['phone'] : 'N/A';
        $validated['source'] = !empty($validated['source']) ? $validated['source'] : 'Website Enquiry';

        $rawLead = RawLead::create($this->filterExistingColumns('raw_leads', $validated));

        $cols = $this->hasAssignmentColumns();
        return response()->json($rawLead->load($this->eagerRelations($cols)), 201);
    }

    public function bulkImport(Request $request)
    {
        $validated = $request->validate([
            'leads' => 'required|array|min:1',
            'leads.*.name' => 'required|string|max:255',
            'leads.*.contact_person' => 'nullable|string|max:120',
            'leads.*.email' => 'nullable|string|max:255',
            'leads.*.phone' => 'nullable|string|max:100',
            'leads.*.source' => 'nullable|string|max:255',
            'leads.*.trade_type' => 'nullable|string|max:40',
            'leads.*.transport_mode' => 'nullable|string|max:40',
            'leads.*.shipment_mode' => 'nullable|string|max:40',
            'leads.*.container_type' => 'nullable|string|max:60',
            'leads.*.origin_country' => 'nullable|string|max:100',
            'leads.*.origin_port' => 'nullable|string|max:120',
            'leads.*.destination_country' => 'nullable|string|max:100',
            'leads.*.destination_port' => 'nullable|string|max:120',
            'leads.*.incoterms' => 'nullable|string|max:30',
            'leads.*.commodity' => 'nullable|string|max:255',
            'leads.*.hs_code' => 'nullable|string|max:50',
            'leads.*.weight_kg' => 'nullable|string|max:60',
            'leads.*.volume_cbm' => 'nullable|string|max:60',
            'leads.*.packages' => 'nullable|string|max:60',
            'leads.*.cargo_type' => 'nullable|string|max:60',
            'leads.*.expected_date' => 'nullable|string|max:40',
            'leads.*.dateAdded' => 'nullable|string|max:50',
            'leads.*.notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $userId = $user ? $user->id : null;
        $today = date('Y-m-d');

        $created = DB::transaction(function () use ($validated, $userId, $today) {
            $items = [];
            foreach ($validated['leads'] as $row) {
                $record = [
                    'user_id' => $userId,
                    'name' => trim($row['name']),
                    'email' => isset($row['email']) ? trim($row['email']) : '',
                    'phone' => !empty($row['phone']) ? trim($row['phone']) : 'N/A',
                    'source' => !empty($row['source']) ? trim($row['source']) : 'Bulk Import',
                    'status' => 'Unassigned',
                    'dateAdded' => !empty($row['dateAdded']) ? $row['dateAdded'] : $today,
                    'notes' => isset($row['notes']) ? trim($row['notes']) : null,
                ];

                foreach (self::LOGISTICS_FIELDS as $field) {
                    if (isset($row[$field]) && $row[$field] !== '') {
                        $record[$field] = trim((string) $row[$field]);
                    }
                }

                $items[] = RawLead::create($this->filterExistingColumns('raw_leads', $record));
            }
            return $items;
        });

        return response()->json([
            'message' => count($created) . ' enquiries imported successfully.',
            'count' => count($created),
            'enquiries' => $created,
        ], 201);
    }

    public function assign(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:raw_leads,id',
            'sales_person_id' => 'required|integer|exists:users,id',
        ]);

        $user = $request->user();
        $salesPerson = User::findOrFail($validated['sales_person_id']);

        if ($user && !$user->isSuperAdmin() && (int) $salesPerson->id !== (int) $user->id) {
            return response()->json([
                'message' => 'Unauthorized. Only Super Admin can assign enquiries to sales persons.'
            ], 403);
        }

        $cols = $this->hasAssignmentColumns();

        $rawLeadsQuery = RawLead::whereIn('id', $validated['ids']);
        if ($user && !$user->isSuperAdmin()) {
            $rawLeadsQuery->where('user_id', $user->id);
        }
        $rawLeads = $rawLeadsQuery->get();

        if ($rawLeads->isEmpty()) {
            return response()->json(['message' => 'No matching enquiries found to assign.'], 404);
        }

        $updated = DB::transaction(function () use ($rawLeads, $salesPerson, $cols) {
            $results = [];

            foreach ($rawLeads as $rawLead) {
                $lead = null;
                if ($cols['lead_id'] && $rawLead->lead_id) {
                    $lead = Lead::find($rawLead->lead_id);
                }

                if ($lead) {
                    $lead->update([
                        'user_id' => $salesPerson->id,
                    ]);
                } else {
                    $notesPayload = [];
                    if (!empty($rawLead->notes)) {
                        $decoded = json_decode($rawLead->notes, true);
                        if (is_array($decoded)) {
                            $notesPayload = $decoded;
                        } else {
                            $notesPayload = [[
                                'id' => (string) (time() . '_' . $rawLead->id),
                                'text' => $rawLead->notes,
                                'author' => $rawLead->source ?: 'Enquiry Intake',
                                'time' => date('M j, Y')
                            ]];
                        }
                    }

                    // Build informative route & program summary for pipeline card
                    $originStr = trim(implode(', ', array_filter([$rawLead->origin_port ?? '', $rawLead->origin_country ?? ''])));
                    $destStr = trim(implode(', ', array_filter([$rawLead->destination_port ?? '', $rawLead->destination_country ?? ''])));
                    $routeStr = ($originStr && $destStr) ? "{$originStr} → {$destStr}" : ($originStr ?: ($destStr ?: ($rawLead->source ?: 'Direct RFQ')));

                    $modeParts = array_filter([
                        $rawLead->trade_type ?? null,
                        $rawLead->transport_mode ?? null,
                        !empty($rawLead->shipment_mode) ? "({$rawLead->shipment_mode})" : null,
                    ]);
                    $programSummary = !empty($modeParts) ? implode(' • ', $modeParts) : ($rawLead->commodity ?: 'Freight / Logistics');

                    $leadPayload = [
                        'user_id' => $salesPerson->id,
                        'name' => $rawLead->name ?: 'New Enquiry',
                        'email' => $rawLead->email ?: '',
                        'phone' => $rawLead->phone ?: 'N/A',
                        'location' => $routeStr,
                        'program' => $programSummary,
                        'type' => 'raw',
                        'status' => 'New',
                        'notes' => json_encode($notesPayload),
                    ];

                    foreach (self::LOGISTICS_FIELDS as $field) {
                        if (Schema::hasColumn('leads', $field) && isset($rawLead->$field)) {
                            $leadPayload[$field] = $rawLead->$field;
                        }
                    }

                    $lead = Lead::create($leadPayload);
                }

                $updateData = [
                    'status' => 'Assigned',
                    'user_id' => $salesPerson->id,
                ];
                if ($cols['assigned_to']) {
                    $updateData['assigned_to'] = $salesPerson->id;
                }
                if ($cols['lead_id']) {
                    $updateData['lead_id'] = $lead->id;
                }
                if ($cols['assigned_at']) {
                    $updateData['assigned_at'] = now();
                }

                $rawLead->update($updateData);
                $results[] = $rawLead->fresh($this->eagerRelations($cols));
            }

            return $results;
        });

        return response()->json([
            'message' => count($updated) . ' enquiry(s) assigned to ' . $salesPerson->name . ' and moved to Sales Pipeline.',
            'count' => count($updated),
            'enquiries' => $updated,
        ]);
    }

    public function update(Request $request, $id)
    {
        $rawLead = RawLead::findOrFail($id);
        $user = $request->user();
        $cols = $this->hasAssignmentColumns();

        if ($user && !$user->isSuperAdmin() && $rawLead->user_id != $user->id && (!$cols['assigned_to'] || $rawLead->assigned_to != $user->id)) {
            return response()->json(['message' => 'Unauthorized to update this enquiry.'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'contact_person' => 'nullable|string|max:120',
            'email' => 'nullable|string|max:255',
            'phone' => 'nullable|string|max:100',
            'source' => 'nullable|string|max:255',
            'trade_type' => 'nullable|string|max:40',
            'transport_mode' => 'nullable|string|max:40',
            'shipment_mode' => 'nullable|string|max:40',
            'container_type' => 'nullable|string|max:60',
            'origin_country' => 'nullable|string|max:100',
            'origin_port' => 'nullable|string|max:120',
            'destination_country' => 'nullable|string|max:100',
            'destination_port' => 'nullable|string|max:120',
            'incoterms' => 'nullable|string|max:30',
            'commodity' => 'nullable|string|max:255',
            'hs_code' => 'nullable|string|max:50',
            'weight_kg' => 'nullable|string|max:60',
            'volume_cbm' => 'nullable|string|max:60',
            'packages' => 'nullable|string|max:60',
            'cargo_type' => 'nullable|string|max:60',
            'expected_date' => 'nullable|string|max:40',
            'status' => 'nullable|string|max:100',
            'dateAdded' => 'nullable|string|max:50',
            'notes' => 'nullable|string',
        ]);

        $rawLead->update($this->filterExistingColumns('raw_leads', $validated));
        return response()->json($rawLead->load($this->eagerRelations($cols)));
    }

    public function destroy(Request $request, $id)
    {
        $rawLead = RawLead::findOrFail($id);
        $user = $request->user();
        $cols = $this->hasAssignmentColumns();

        if ($user && !$user->isSuperAdmin() && $rawLead->user_id != $user->id && (!$cols['assigned_to'] || $rawLead->assigned_to != $user->id)) {
            return response()->json(['message' => 'Unauthorized to delete this enquiry.'], 403);
        }

        $rawLead->delete();
        return response()->json(null, 204);
    }

    public function bulkDestroy(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer|exists:raw_leads,id'
        ]);

        $user = $request->user();
        $query = RawLead::whereIn('id', $validated['ids']);

        if ($user && !$user->isSuperAdmin()) {
            $query->where('user_id', $user->id);
        }

        $deletedCount = $query->delete();

        return response()->json([
            'message' => 'Enquiries deleted successfully',
            'count' => $deletedCount
        ]);
    }

    public function downloadTemplate($type)
    {
        if ($type === 'csv') {
            $filename = 'shri_datta_raw_leads_template.csv';
            $contentType = 'text/csv; charset=UTF-8';
        } else {
            $filename = 'shri_datta_raw_leads_template.xlsx';
            $contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        }

        $filePath = public_path($filename);
        if (!file_exists($filePath)) {
            $altPath = base_path('../public/' . $filename);
            if (file_exists($altPath)) {
                $filePath = $altPath;
            }
        }

        if (!file_exists($filePath)) {
            return response()->json(['error' => 'Template file not found'], 404);
        }

        return response()->download($filePath, $filename, [
            'Content-Type' => $contentType,
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0'
        ]);
    }
}
