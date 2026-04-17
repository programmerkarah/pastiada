<?php

namespace App\Http\Requests;

use App\Models\UsulanPengadaanItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StorePerencanaanPengadaanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'judul' => 'required|string|max:255',
            'deskripsi' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.usulan_pengadaan_item_id' => 'nullable|exists:usulan_pengadaan_items,id',
            'items.*.source_usulan_pengadaan_item_ids' => 'nullable|array',
            'items.*.source_usulan_pengadaan_item_ids.*' => 'integer|distinct|exists:usulan_pengadaan_items,id',
            'items.*.nama_barang' => 'required|string|max:255',
            'items.*.spesifikasi' => 'nullable|string',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.unit' => 'required|string|max:50',
            'items.*.estimated_price' => 'required|numeric|gt:0',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $items = $this->input('items', []);
            $allSourceIds = [];
            $currentPerencanaan = $this->route('perencanaan');

            foreach ($items as $index => $item) {
                $sourceIds = collect($item['source_usulan_pengadaan_item_ids'] ?? [])
                    ->filter()
                    ->map(fn ($id) => (int) $id)
                    ->unique()
                    ->values();

                if ($sourceIds->isEmpty() && ! empty($item['usulan_pengadaan_item_id'])) {
                    $sourceIds = collect([(int) $item['usulan_pengadaan_item_id']]);
                }

                foreach ($sourceIds as $sourceId) {
                    $allSourceIds[] = $sourceId;
                }

                if ($sourceIds->count() > 1) {
                    $sourceItems = UsulanPengadaanItem::query()
                        ->whereIn('id', $sourceIds->all())
                        ->get(['id', 'unit']);

                    if ($sourceItems->count() !== $sourceIds->count()) {
                        $validator->errors()->add("items.$index.source_usulan_pengadaan_item_ids", 'Sebagian item usulan yang dipilih tidak ditemukan.');

                        continue;
                    }

                    if ($sourceItems->pluck('unit')->unique()->count() !== 1) {
                        $validator->errors()->add("items.$index.source_usulan_pengadaan_item_ids", 'Item usulan yang digabung harus memiliki satuan yang sama.');
                    }
                }

                if ($sourceIds->isNotEmpty()) {
                    $alreadyUsedSourceIds = UsulanPengadaanItem::query()
                        ->whereIn('id', $sourceIds->all())
                        ->where(function ($query) use ($currentPerencanaan) {
                            $query->whereHas('perencanaanItems', function ($relationQuery) use ($currentPerencanaan) {
                                if ($currentPerencanaan) {
                                    $relationQuery->where('perencanaan_pengadaan_id', '!=', $currentPerencanaan->id);
                                }
                            })->orWhereHas('sourcePerencanaanItems', function ($relationQuery) use ($currentPerencanaan) {
                                if ($currentPerencanaan) {
                                    $relationQuery->where('perencanaan_pengadaan_id', '!=', $currentPerencanaan->id);
                                }
                            });
                        })
                        ->pluck('id');

                    if ($alreadyUsedSourceIds->isNotEmpty()) {
                        $validator->errors()->add("items.$index.source_usulan_pengadaan_item_ids", 'Sebagian item usulan yang dipilih sudah digunakan pada perencanaan lain.');
                    }
                }
            }

            $duplicates = collect($allSourceIds)
                ->countBy()
                ->filter(fn ($count) => $count > 1)
                ->keys();

            if ($duplicates->isNotEmpty()) {
                $validator->errors()->add('items', 'Satu item usulan tidak boleh dipakai pada lebih dari satu baris perencanaan.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul perencanaan harus diisi',
            'items.required' => 'Minimal harus ada 1 item',
            'items.*.nama_barang.required' => 'Nama barang harus diisi',
            'items.*.qty.required' => 'Jumlah harus diisi',
            'items.*.estimated_price.required' => 'Harga estimasi harus diisi',
            'items.*.estimated_price.gt' => 'Harga estimasi harus lebih dari 0',
            'items.*.source_usulan_pengadaan_item_ids.*.distinct' => 'Item usulan yang sama tidak boleh dipilih dua kali dalam satu baris.',
        ];
    }
}
