<?php

namespace App\Http\Controllers;

use App\Models\Plant;
use Illuminate\Http\Request;

class PlantController extends Controller
{
    private function resolvePlant($plant)
    {
        if ($plant instanceof Plant && $plant->exists) {
            return $plant;
        }

        $id = $plant instanceof Plant
            ? (request()->route('plant') ?? request()->route('university') ?? request()->route('id') ?? $plant->id)
            : $plant;

        return Plant::findOrFail($id);
    }

    public function index(Request $request)
    {
        return Plant::with('user:id,name,username')->orderBy('id', 'desc')->get();
    }

    public function store(Request $request)
    {
        $data = $request->except(['user', 'created_at', 'updated_at', '_method']);
        $user = $request->user();
        if ($user) {
            $data['user_id'] = ($user->isSuperAdmin() && $request->filled('user_id'))
                ? $request->user_id
                : $user->id;
        }

        $plant = Plant::create($data);
        return response()->json($plant->load('user:id,name,username'), 201);
    }

    public function show($plant)
    {
        $plant = $this->resolvePlant($plant);
        return response()->json($plant->load('user:id,name,username'));
    }

    public function update(Request $request, $plant)
    {
        $plant = $this->resolvePlant($plant);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $plant->user_id && $plant->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to update this plant.'], 403);
        }

        $data = $request->except(['user', 'created_at', 'updated_at', 'id', '_method']);
        $plant->update($data);
        return response()->json($plant->load('user:id,name,username'));
    }

    public function destroy(Request $request, $plant)
    {
        $plant = $this->resolvePlant($plant);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $plant->user_id && $plant->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to delete this plant.'], 403);
        }

        $plant->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
