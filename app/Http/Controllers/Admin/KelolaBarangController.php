<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DraftStokPersediaan;
use App\Models\Persediaan;
use App\Models\User;
use App\Notifications\BarangBaru;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class KelolaBarangController extends Controller
{
    public function masterKodefikasi()
    {
        $bidang = DB::table('persediaan_bid')
            ->select('kdbid', 'nmbid')
            ->orderBy('kdbid')
            ->get();

        $kelompok = DB::table('persediaan_kel')
            ->select('kdbid', 'kdkel', 'nmkel')
            ->orderBy('kdbid')
            ->orderBy('kdkel')
            ->get();

        $subkelompok = DB::table('persediaan_subkel')
            ->select('kdbid', 'kdkel', 'kdsubkel', 'nmsubkel')
            ->orderBy('kdbid')
            ->orderBy('kdkel')
            ->orderBy('kdsubkel')
            ->get();

        $subsubkelompok = DB::table('persediaan_subsubkel')
            ->select('kdbid', 'kdkel', 'kdsubkel', 'kdsubsubkel', 'nmsubsubkel')
            ->orderBy('kdbid')
            ->orderBy('kdkel')
            ->orderBy('kdsubkel')
            ->orderBy('kdsubsubkel')
            ->get();

        return Inertia::render('persediaan/MasterKodefikasiBarang', [
            'bidang' => $bidang,
            'kelompok' => $kelompok,
            'subkelompok' => $subkelompok,
            'subsubkelompok' => $subsubkelompok,
            'summary' => [
                'total_bidang' => $bidang->count(),
                'total_kelompok' => $kelompok->count(),
                'total_subkelompok' => $subkelompok->count(),
                'total_subsubkelompok' => $subsubkelompok->count(),
            ],
        ]);
    }

    // Ambil data Bidang
    public function getBid()
    {
        $data = DB::table('persediaan_bid')->select('kdbid', 'nmbid')->get();
        $encoded = base64_encode(json_encode($data));

        return response()->json(['data' => $encoded]);
    }

    // Ambil data Kelompok berdasarkan Bidang
    public function getKel(Request $request)
    {
        $kdbid = $request->input('kdbid');
        $data = DB::table('persediaan_kel')->where('kdbid', $kdbid)->select('kdkel', 'nmkel')->get();
        $encoded = base64_encode(json_encode($data));

        return response()->json(['data' => $encoded]);
    }

    // Ambil data SubKelompok berdasarkan Bidang dan Kelompok
    public function getSubKel(Request $request)
    {
        $kdbid = $request->input('kdbid');
        $kdkel = $request->input('kdkel');
        $data = DB::table('persediaan_subkel')->where('kdbid', $kdbid)->where('kdkel', $kdkel)->select('kdsubkel', 'nmsubkel')->get();
        $encoded = base64_encode(json_encode($data));

        return response()->json(['data' => $encoded]);
    }

    // Ambil data SubSubKelompok berdasarkan Bidang, Kelompok, dan SubKelompok
    public function getSubSubKel(Request $request)
    {
        $kdbid = $request->input('kdbid');
        $kdkel = $request->input('kdkel');
        $kdsubkel = $request->input('kdsubkel');
        $data = DB::table('persediaan_subsubkel')->where('kdbid', $kdbid)->where('kdkel', $kdkel)->where('kdsubkel', $kdsubkel)->select('kdsubsubkel', 'nmsubsubkel')->get();
        $encoded = base64_encode(json_encode($data));

        return response()->json(['data' => $encoded]);
    }

    public function create()
    {
        return Inertia::render('admin/create');
    }

    public function store(Request $request)
    {
        if ($request->has('data')) {
            $res = json_decode(base64_decode($request->input('data')), true);
        } else {
            abort(404);
        }

        validator($res, [
            'nama_barang' => 'required|string|max:255',
            'merk' => 'required|string|max:255',
            'kategori' => 'required|string|max:255',
            'satuan' => 'required|string|max:255',
            'stok_barang' => 'required|integer|min:0',
        ]);

        DB::beginTransaction();
        try {
            // Generate nomor_barang: kodefikasi + 6 digit index
            $existing = Persediaan::where('nama_barang', $res['nama_barang'])
                ->where('merk', $res['merk'])->first();

            if ($existing) {
                $errors = [
                    'error' => 'Barang dengan nama dan merk ini sudah ada, Edit barang dari menu Stok Persediaan.',
                ];

                ActivityLog::log(
                    'Create Barang Draft Ditolak',
                    'barang',
                    "Pengajuan barang ditolak karena duplikat: {$res['nama_barang']} - {$res['merk']}",
                    'warning',
                    [
                        'nama_barang' => $res['nama_barang'],
                        'merk' => $res['merk'],
                    ]
                );

                // Jika request Inertia, kirim error validasi dengan status 422
                if ($request->inertia()) {
                    return Inertia::render('admin/create', [
                        'errors' => $errors,
                    ])->toResponse($request)->setStatusCode(422);
                }

                // Jika request biasa, redirect dengan error
                return redirect()->back()->with('errors', $errors);
            } else {
                // Jika barang baru, simpan ke stok_persediaan
                // $maxIndex = Persediaan::where('kodefikasi_barang', '1.' . $request->kodefikasi_barang)
                //     ->selectRaw('MAX(CAST(SUBSTRING(kode_barang, LENGTH(kode_barang) - 5, 6) AS UNSIGNED)) as max_index')
                //     ->value('max_index');
                // $newIndex = (int) $maxIndex + 1;
                // $kode_barang = $request->kodefikasi_barang . str_pad($newIndex, 6, '0', STR_PAD_LEFT);
                $stok = Persediaan::create([
                    // 'kodefikasi_barang' => '1.' . $request->kodefikasi_barang,
                    'kode_barang' => '',
                    'nama_barang' => '',
                    'merk' => '',
                    'kategori' => '',
                    'satuan' => '',
                    'stok_barang' => 0,
                    'stok_tersedia' => 0,
                    'stok_booking' => 0,
                    'flag_active' => 0,
                    'flag_revisi' => 0,
                    'created_by' => Auth::id(),
                ]);

                $draft = DraftStokPersediaan::create([
                    'id_barang' => $stok->id_barang,
                    'nama_barang' => $res['nama_barang'],
                    'merk' => $res['merk'],
                    'kategori' => $res['kategori'],
                    'satuan' => $res['satuan'],
                    'jumlah_barang' => $res['stok_barang'],
                    'created_by' => Auth::id(),
                    'approved_by' => null,
                    'status_draft' => 1,
                ]);

                // Log activity
                ActivityLog::log(
                    'Create Barang Draft',
                    'barang',
                    "Mengajukan barang baru: {$res['nama_barang']} - {$res['merk']}",
                    'success',
                    ['nama_barang' => $res['nama_barang'], 'merk' => $res['merk']]
                );

                DB::commit();

                // Notify all Verifikators about the new barang
                $verifikators = User::whereHas('roles', fn ($q) => $q->where('name', 'Verifikator'))->get();
                $operator = Auth::user();
                Notification::send($verifikators, new BarangBaru($draft, $operator?->name ?? 'Operator'));

                return redirect()->route('persediaan.index')->with('success', 'Barang berhasil diajukan, menunggu verifikasi.');
            }
        } catch (\Throwable $e) {
            DB::rollBack();

            ActivityLog::log(
                'Create Barang Draft Gagal',
                'error',
                'Gagal mengajukan draft barang baru: '.$e->getMessage(),
                'error',
                [
                    'exception' => $e::class,
                    'nama_barang' => $res['nama_barang'] ?? null,
                    'merk' => $res['merk'] ?? null,
                ]
            );
            report($e);

            return redirect()->route('persediaan.create')->with('error', 'Gagal menyimpan barang: '.$e->getMessage());
        }
    }
}
