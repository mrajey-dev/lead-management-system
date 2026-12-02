<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    private function resolveProduct($product)
    {
        if ($product instanceof Product && $product->exists) {
            return $product;
        }

        $id = $product instanceof Product
            ? (request()->route('product') ?? request()->route('course') ?? request()->route('id') ?? $product->id)
            : $product;

        return Product::findOrFail($id);
    }

    public function index(Request $request)
    {
        return Product::with('user:id,name,username')->orderBy('id', 'desc')->get();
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

        $product = Product::create($data);
        return response()->json($product->load('user:id,name,username'), 201);
    }

    public function show($product)
    {
        $product = $this->resolveProduct($product);
        return response()->json($product->load('user:id,name,username'));
    }

    public function update(Request $request, $product)
    {
        $product = $this->resolveProduct($product);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $product->user_id && $product->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to update this product.'], 403);
        }

        $data = $request->except(['user', 'created_at', 'updated_at', 'id', '_method']);
        $product->update($data);
        return response()->json($product->load('user:id,name,username'));
    }

    public function destroy(Request $request, $product)
    {
        $product = $this->resolveProduct($product);
        $user = $request->user();
        if ($user && !$user->isSuperAdmin() && $product->user_id && $product->user_id != $user->id) {
            return response()->json(['message' => 'Unauthorized to delete this product.'], 403);
        }

        $product->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
