<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUsulanPengadaanRequest;
use App\Http\Requests\UpdateUsulanPengadaanRequest;
use App\Models\ActivityLog;
use App\Models\User;
use App\Models\UsulanPengadaan;
use App\Notifications\UsulanPengadaanDikirim;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

class UsulanPengadaanController extends Controller
{
    public function index(): Response|RedirectResponse
    {
        $user = Auth::user();

        if (! $user) {
            return redirect()->route('login');
        }

        $userRole = $user->role;

        // User hanya bisa lihat usulan milik sendiri
        // Role lain (Admin, PPK, Pejabat Pengadaan, dll) bisa lihat semua
        $query = UsulanPengadaan::with(['user', 'items', 'reviewer'])
            ->latest();

        if ($userRole === 'User') {
            $query->where('user_id', Auth::id());
        }

        $usulan = $query->paginate(10);

        return Inertia::render('Usulan/Index', [
            'usulan' => $usulan,
            'canCreate' => $userRole === 'User', // Hanya User yang bisa create usulan baru
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Usulan/Create');
    }

    public function store(StoreUsulanPengadaanRequest $request)
    {
        /** @var UsulanPengadaan|null $usulan */
        $usulan = null;

        DB::transaction(function () use ($request, &$usulan) {
            $submitImmediately = $request->boolean('submit_immediately');

            $usulan = UsulanPengadaan::create([
                'user_id' => Auth::id(),
                'judul' => $request->judul,
                'keterangan' => $request->keterangan,
                'status' => $submitImmediately ? 'diajukan' : 'draft',
            ]);

            foreach ($request->items as $item) {
                $usulan->items()->create($item);
            }

            $action = $submitImmediately ? 'Submit Usulan' : 'Create Usulan';
            $description = $submitImmediately
                ? "Usulan \"{$usulan->judul}\" berhasil dibuat dan diajukan ke PPK"
                : "Usulan \"{$usulan->judul}\" berhasil dibuat sebagai draft";

            ActivityLog::log($action, 'usulan_pengadaan', $description, 'success', [
                'usulan_id' => $usulan->id,
                'items_count' => count($request->items),
            ]);
        });

        if ($request->boolean('submit_immediately')) {
            if (! $usulan instanceof UsulanPengadaan) {
                return redirect()->route('usulan.pengadaan.index')
                    ->with('error', 'Gagal mengajukan usulan');
            }

            // Notify all PPK users about the new usulan
            $ppkUsers = User::whereHas('roles', fn ($q) => $q->where('name', 'PPK'))->get();
            Notification::send($ppkUsers, new UsulanPengadaanDikirim($usulan));

            return redirect()->route('usulan.pengadaan.index')
                ->with('success', 'Usulan berhasil diajukan dan menunggu review PPK');
        }

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil disimpan sebagai draft');
    }

    public function edit(UsulanPengadaan $usulan): Response|\Illuminate\Http\RedirectResponse
    {
        if ($usulan->user_id !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke usulan ini');
        }

        if (! $usulan->isDraft()) {
            return redirect()->route('usulan.pengadaan.show', $usulan)
                ->with('error', 'Hanya usulan draft yang dapat diedit');
        }

        $usulan->load('items');

        return Inertia::render('Usulan/Edit', [
            'usulan' => $usulan,
        ]);
    }

    public function show(UsulanPengadaan $usulan): Response
    {
        $user = Auth::user();
        $userRole = $user->role;

        // User hanya bisa lihat usulan milik sendiri
        // Role lain (Admin, PPK, Pejabat Pengadaan, dll) bisa lihat semua
        if ($userRole === 'User' && $usulan->user_id !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke usulan ini');
        }

        $usulan->load(['user', 'items', 'reviewer']);

        // Hanya User owner yang bisa edit/delete - Admin hanya bisa view
        $canEdit = $userRole === 'User' && $usulan->user_id === Auth::id();

        return Inertia::render('Usulan/Show', [
            'usulan' => $usulan,
            'canEdit' => $canEdit,
        ]);
    }

    public function update(UpdateUsulanPengadaanRequest $request, UsulanPengadaan $usulan)
    {
        if (! $usulan->isDraft()) {
            return back()->with('error', 'Hanya usulan draft yang dapat diubah');
        }

        if ($usulan->user_id !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke usulan ini');
        }

        DB::transaction(function () use ($request, $usulan) {
            $usulan->update([
                'judul' => $request->judul,
                'keterangan' => $request->keterangan,
            ]);

            $usulan->items()->delete();
            foreach ($request->items as $item) {
                $usulan->items()->create($item);
            }

            ActivityLog::log('Update Usulan', 'usulan_pengadaan', "Usulan \"{$usulan->judul}\" berhasil diperbarui", 'success', [
                'usulan_id' => $usulan->id,
                'items_count' => count($request->items),
            ]);
        });

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil diperbarui');
    }

    public function submit(UsulanPengadaan $usulan)
    {
        if ($usulan->user_id !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke usulan ini');
        }

        if (! $usulan->submit()) {
            return back()->with('error', 'Usulan tidak dapat diajukan');
        }

        ActivityLog::log('Submit Usulan', 'usulan_pengadaan', "Usulan \"{$usulan->judul}\" berhasil diajukan ke PPK", 'success', [
            'usulan_id' => $usulan->id,
        ]);

        // Notify all PPK users
        $ppkUsers = User::whereHas('roles', fn ($q) => $q->where('name', 'PPK'))->get();
        Notification::send($ppkUsers, new UsulanPengadaanDikirim($usulan));

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil diajukan dan menunggu review PPK');
    }

    public function destroy(UsulanPengadaan $usulan)
    {
        if ($usulan->user_id !== Auth::id()) {
            abort(403, 'Tidak memiliki akses ke usulan ini');
        }

        if (! $usulan->isDraft()) {
            return back()->with('error', 'Hanya usulan draft yang dapat dihapus');
        }

        $judul = $usulan->judul;
        $usulanId = $usulan->id;
        $usulan->delete();

        ActivityLog::log('Delete Usulan', 'usulan_pengadaan', "Usulan \"{$judul}\" berhasil dihapus", 'success', [
            'usulan_id' => $usulanId,
        ]);

        return redirect()->route('usulan.pengadaan.index')
            ->with('success', 'Usulan berhasil dihapus');
    }
}
