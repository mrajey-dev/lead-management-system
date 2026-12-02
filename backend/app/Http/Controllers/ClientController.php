<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ClientController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Client::with(['documents', 'user:id,name,username'])->orderBy('id', 'desc');

        if ($user) {
            if (!$user->isSuperAdmin()) {
                $query->where('user_id', $user->id);
            } elseif ($request->filled('user_id')) {
                $query->where('user_id', $request->user_id);
            }
        }

        $clients = $query->get();
        $emails = $clients->pluck('email')->filter()->toArray();

        $leadsQuery = Lead::whereIn('email', $emails);
        if ($user && !$user->isSuperAdmin()) {
            $leadsQuery->where('user_id', $user->id);
        }
        $leads = $leadsQuery->get()->keyBy('email');

        $clients->each(function($client) use ($leads) {
            $client->lead_type = isset($leads[$client->email]) ? $leads[$client->email]->type : null;
        });

        return response()->json($clients);
    }

    public function applications(Request $request)
    {
        $user = $request->user();
        $leadsQuery = Lead::where('type', 'approved');

        if ($user) {
            if (!$user->isSuperAdmin()) {
                $leadsQuery->where('user_id', $user->id);
            } elseif ($request->filled('user_id')) {
                $leadsQuery->where('user_id', $request->user_id);
            }
        }

        $approvedLeads = $leadsQuery->get();
        $emails = $approvedLeads->pluck('email')->filter()->toArray();
        $phones = $approvedLeads->pluck('phone')->filter()->toArray();

        $clientsQuery = Client::with(['documents', 'user:id,name,username'])
            ->where(function($q) use ($emails, $phones) {
                $q->whereIn('email', $emails)
                  ->orWhereIn('phone', $phones);
            })
            ->orderBy('id', 'desc');

        if ($user) {
            if (!$user->isSuperAdmin()) {
                $clientsQuery->where('user_id', $user->id);
            } elseif ($request->filled('user_id')) {
                $clientsQuery->where('user_id', $request->user_id);
            }
        }

        $clients = $clientsQuery->get();

        $clients->each(function($client) {
            $client->lead_type = 'approved';
        });

        return response()->json($clients);
    }

    public function store(Request $request)
    {
        $data = $request->except(['documents', 'document_names', '_method', 'lead_type']);
        $user = $request->user();

        if ($user) {
            if ($user->isSuperAdmin() && $request->filled('user_id')) {
                $data['user_id'] = $request->user_id;
            } else {
                $data['user_id'] = $user->id;
            }
        }

        $client = Client::create($data);
        $this->handleDocuments($request, $client);
        return response()->json($client->load(['documents', 'user:id,name,username']), 201);
    }

    private function resolveClient($client)
    {
        if ($client instanceof Client && $client->exists) {
            return $client;
        }

        $id = $client instanceof Client
            ? (request()->route('client') ?? request()->route('student') ?? request()->route('id') ?? $client->id)
            : $client;

        return Client::findOrFail($id);
    }

    public function show(Request $request, $client)
    {
        $client = $this->resolveClient($client);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $client->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to view this client.'], 403);
        }

        return response()->json($client->load(['documents', 'user:id,name,username']));
    }

    public function update(Request $request, $client)
    {
        $client = $this->resolveClient($client);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $client->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to update this client.'], 403);
        }

        $data = $request->except(['documents', 'document_names', '_method', 'lead_type', 'user', 'created_at', 'updated_at', 'id']);
        $client->update($data);
        $this->handleDocuments($request, $client);
        return response()->json($client->load(['documents', 'user:id,name,username']));
    }

    public function destroy(Request $request, $client)
    {
        $client = $this->resolveClient($client);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $client->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to delete this client.'], 403);
        }

        foreach ($client->documents as $doc) {
            Storage::disk('public')->delete($doc->file_path);
        }
        $client->delete();
        return response()->json(['message' => 'Deleted']);
    }

    public function deleteDocument(Request $request, $client, $documentId)
    {
        $client = $this->resolveClient($client);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $client->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized.'], 403);
        }

        $doc = $client->documents()->find($documentId);
        if ($doc) {
            Storage::disk('public')->delete($doc->file_path);
            $doc->delete();
            return response()->json(['message' => 'Document deleted']);
        }
        return response()->json(['message' => 'Document not found'], 404);
    }

    private function handleDocuments(Request $request, Client $client)
    {
        if ($request->hasFile('documents')) {
            $files = $request->file('documents');
            $names = $request->input('document_names', []);

            foreach ($files as $index => $file) {
                $path = $file->store('documents', 'public');
                $name = $names[$index] ?? $file->getClientOriginalName();

                $client->documents()->create([
                    'document_name' => $name,
                    'file_path' => $path
                ]);
            }
        }
    }
}
