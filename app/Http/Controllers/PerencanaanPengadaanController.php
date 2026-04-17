<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePerencanaanPengadaanRequest;
use App\Models\ActivityLog;
use App\Models\PerencanaanPengadaan;
use App\Models\PerencanaanPengadaanItem;
use App\Models\User;
use App\Models\UsulanPengadaanItem;
use App\Notifications\PerencanaanDikirim;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class PerencanaanPengadaanController extends Controller
{
    public function index(): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        // Pejabat Pengadaan hanya bisa lihat perencanaan milik sendiri
        // Role lain (Admin, PPK, dll) bisa lihat semua
        $query = PerencanaanPengadaan::with(['creator', 'approver', 'items.usulanPengadaanItem', 'items.sourceUsulanItems'])
            ->latest();

        if ($userRole === 'Pejabat Pengadaan') {
            $query->where('created_by', Auth::id());
        }

        $perencanaan = $query->paginate(10);

        return Inertia::render('Perencanaan/Index', [
            'perencanaan' => $perencanaan,
            'canCreate' => in_array($userRole, ['Admin', 'Pejabat Pengadaan']),
        ]);
    }

    public function create(): Response
    {
        $availableItems = $this->getAvailableUsulanItems();

        return Inertia::render('Perencanaan/Create', [
            'availableItems' => $availableItems,
        ]);
    }

    public function store(StorePerencanaanPengadaanRequest $request)
    {
        DB::transaction(function () use ($request) {
            $perencanaan = PerencanaanPengadaan::create([
                'created_by' => Auth::id(),
                'judul' => $request->judul,
                'deskripsi' => $request->deskripsi,
                'status' => 'draft',
            ]);

            $this->syncPerencanaanItems($perencanaan, $request->items);

            $perencanaan->calculateTotal();

            ActivityLog::log('Create Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" berhasil dibuat", 'success', [
                'perencanaan_id' => $perencanaan->id,
                'items_count' => count($request->items),
            ]);
        });

        return redirect()->route('perencanaan.pengadaan.index')
            ->with('success', 'Perencanaan berhasil disimpan sebagai draft');
    }

    public function show(PerencanaanPengadaan $perencanaan): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        // Pejabat Pengadaan hanya bisa lihat perencanaan milik sendiri
        // Role lain (Admin, PPK, dll) bisa lihat semua
        if ($userRole === 'Pejabat Pengadaan' && $perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        $perencanaan->load(['creator', 'approver', 'items.usulanPengadaanItem.usulanPengadaan', 'items.sourceUsulanItems.usulanPengadaan']);

        // Hanya owner (atau Admin) yang bisa edit
        $canEdit = in_array($userRole, ['Admin', 'Pejabat Pengadaan']) &&
                   ($perencanaan->created_by === Auth::id() || $userRole === 'Admin');

        // Get available usulan items for editing (items not already in this perencanaan)
        $existingItemIds = $perencanaan->items
            ->flatMap(function (PerencanaanPengadaanItem $item) {
                $sourceIds = $item->sourceUsulanItems->pluck('id');

                if ($sourceIds->isNotEmpty()) {
                    return $sourceIds;
                }

                return $item->usulan_pengadaan_item_id ? [(int) $item->usulan_pengadaan_item_id] : [];
            })
            ->unique()
            ->values()
            ->all();

        $availableItems = $this->getAvailableUsulanItems($perencanaan)
            ->whereNotIn('id', $existingItemIds)
            ->values();

        return Inertia::render('Perencanaan/Show', [
            'perencanaan' => $perencanaan,
            'canEdit' => $canEdit,
            'availableItems' => $availableItems,
        ]);
    }

    public function update(StorePerencanaanPengadaanRequest $request, PerencanaanPengadaan $perencanaan)
    {
        if (! in_array($perencanaan->status, ['draft', 'rejected'])) {
            return back()->with('error', 'Hanya perencanaan draft atau ditolak yang dapat diubah');
        }

        if ($perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        DB::transaction(function () use ($request, $perencanaan) {
            $perencanaan->update([
                'judul' => $request->judul,
                'deskripsi' => $request->deskripsi,
                'status' => 'draft', // Reset to draft after editing
            ]);

            $perencanaan->items()->delete();
            $this->syncPerencanaanItems($perencanaan, $request->items);

            $perencanaan->calculateTotal();

            ActivityLog::log('Update Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" berhasil diperbarui", 'success', [
                'perencanaan_id' => $perencanaan->id,
                'items_count' => count($request->items),
            ]);
        });

        return redirect()->route('perencanaan.pengadaan.show', $perencanaan)
            ->with('success', 'Perencanaan berhasil diperbarui');
    }

    public function submit(PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        if ($perencanaan->status !== 'draft') {
            return back()->with('error', 'Hanya perencanaan draft yang dapat diajukan');
        }

        $perencanaan->update(['status' => 'submitted']);

        ActivityLog::log('Submit Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" berhasil diajukan ke PPK", 'success', [
            'perencanaan_id' => $perencanaan->id,
        ]);

        // Notify all PPK users
        $ppkUsers = User::whereHas('roles', fn ($q) => $q->where('name', 'PPK'))->get();
        Notification::send($ppkUsers, new PerencanaanDikirim($perencanaan));

        return redirect()->route('perencanaan.pengadaan.index')
            ->with('success', 'Perencanaan berhasil diajukan ke PPK');
    }

    public function cancel(PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        if (! in_array($perencanaan->status, ['draft', 'submitted', 'rejected'])) {
            return back()->with('error', 'Perencanaan ini tidak dapat dibatalkan');
        }

        $perencanaan->cancel();

        ActivityLog::log('Cancel Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" dibatalkan", 'success', [
            'perencanaan_id' => $perencanaan->id,
        ]);

        return redirect()->route('perencanaan.pengadaan.index')
            ->with('success', 'Perencanaan berhasil dibatalkan');
    }

    protected function getAvailableUsulanItems(?PerencanaanPengadaan $perencanaan = null)
    {
        $query = UsulanPengadaanItem::with('usulanPengadaan.user')
            ->whereIn('status', ['approved', 'partial'])
            ->whereDoesntHave('perencanaanItems', function ($relationQuery) use ($perencanaan) {
                if ($perencanaan) {
                    $relationQuery->where('perencanaan_pengadaan_id', '!=', $perencanaan->id);
                }
            })
            ->whereDoesntHave('sourcePerencanaanItems', function ($relationQuery) use ($perencanaan) {
                if ($perencanaan) {
                    $relationQuery->where('perencanaan_pengadaan_id', '!=', $perencanaan->id);
                }
            });

        return $query->get();
    }

    protected function syncPerencanaanItems(PerencanaanPengadaan $perencanaan, array $items): void
    {
        foreach ($items as $itemData) {
            $sourceIds = collect($itemData['source_usulan_pengadaan_item_ids'] ?? [])
                ->filter()
                ->map(fn ($id) => (int) $id)
                ->unique()
                ->values();

            if ($sourceIds->isEmpty() && ! empty($itemData['usulan_pengadaan_item_id'])) {
                $sourceIds = collect([(int) $itemData['usulan_pengadaan_item_id']]);
            }

            $sourceItems = $sourceIds->isNotEmpty()
                ? UsulanPengadaanItem::query()->whereIn('id', $sourceIds->all())->get()
                : collect();

            $resolvedQty = $sourceItems->isNotEmpty()
                ? $sourceItems->sum(fn (UsulanPengadaanItem $sourceItem) => $sourceItem->qty_approved ?: $sourceItem->qty_requested)
                : (int) $itemData['qty'];

            $resolvedUnit = $sourceItems->isNotEmpty()
                ? (string) $sourceItems->first()->unit
                : (string) $itemData['unit'];

            $perencanaanItem = $perencanaan->items()->create([
                'usulan_pengadaan_item_id' => $sourceIds->first(),
                'nama_barang' => $itemData['nama_barang'],
                'spesifikasi' => $itemData['spesifikasi'] ?? null,
                'qty' => $resolvedQty,
                'unit' => $resolvedUnit,
                'estimated_price' => $itemData['estimated_price'],
            ]);

            if ($sourceIds->isNotEmpty()) {
                $perencanaanItem->sourceUsulanItems()->sync($sourceIds->all());
            }
        }
    }

    public function reopen(PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        if ($perencanaan->status !== 'rejected') {
            return back()->with('error', 'Hanya perencanaan yang ditolak yang dapat dibuka kembali');
        }

        $perencanaan->reopen();

        ActivityLog::log('Reopen Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$perencanaan->judul}\" dibuka kembali untuk diperbaiki", 'success', [
            'perencanaan_id' => $perencanaan->id,
        ]);

        return redirect()->route('perencanaan.pengadaan.show', $perencanaan)
            ->with('success', 'Perencanaan dibuka kembali untuk diperbaiki');
    }

    public function destroy(PerencanaanPengadaan $perencanaan)
    {
        if ($perencanaan->created_by !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke perencanaan ini');
        }

        if ($perencanaan->status !== 'draft') {
            return back()->with('error', 'Hanya perencanaan draft yang dapat dihapus');
        }

        $judul = $perencanaan->judul;
        $perencanaanId = $perencanaan->id;
        $perencanaan->delete();

        ActivityLog::log('Delete Perencanaan', 'perencanaan_pengadaan', "Perencanaan \"{$judul}\" berhasil dihapus", 'success', [
            'perencanaan_id' => $perencanaanId,
        ]);

        return redirect()->route('perencanaan.pengadaan.index')
            ->with('success', 'Perencanaan berhasil dihapus');
    }
}
