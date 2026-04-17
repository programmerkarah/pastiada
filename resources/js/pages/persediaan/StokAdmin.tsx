import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { BarChart3, Check, CheckIcon, Clock, FileEdit, FileText, FolderOpenDot, Package } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

type InventoryItem = {
    id_barang: number;
    merk: string;
    nama_barang: string;
    kategori: string;
    kodefikasi_barang?: string;
    stok_barang: number;
    stok_tersedia: number;
    stok_booking: number;
    satuan: string;
    status_draft?: number;
    created_at?: string;
    approved_at?: string;
};

const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'aktif', label: 'Aktif' },
    { value: 'draft', label: 'Draft' },
    { value: 'revisi', label: 'Revisi' },
    { value: 'ditolak', label: 'Ditolak' },
];

export default function StokPersediaan({
    itemsArr,
    perPage,
    auth,
}: {
    itemsArr: string; // sekarang string terenkripsi dari backend
    perPage: number;
    auth: { user: { role: string } };
}) {
    // Fungsi submit edit barang status_ditolak=1 dan status_draft=5
    const handleSubmit = () => {
        if (!selectedItem) return;
        console.log(data);
        router.post(
            route('persediaan.update_draft_ditolak'),
            {
                data: encrypt({
                    ...data,
                    id_barang: selectedItem.id_barang,
                }),
            },
            {
                onSuccess: () => {
                    toast.success('Draft revisi metadata barang berhasil diajukan dan menunggu verifikasi');
                    setOpen(false);
                    setConfirming(false);
                    // Refresh data
                    router.post(route('persediaan.index'), {
                        data: encrypt({
                            per_page: rowsPerPage,
                            ...(items.current_page && { page: items.current_page }),
                            nama: searchNama,
                            ...(selectedKategori && { kategori: selectedKategori }),
                        }),
                    });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal membuat draft revisi', { duration: 5000 });
                },
            },
        );
    };
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }
    function decrypt(str: string) {
        return JSON.parse(atob(str));
    }

    // Dekripsi data dari backend
    const [currentItemsArr, setCurrentItemsArr] = useState<string>(itemsArr);
    useEffect(() => {
        setCurrentItemsArr(itemsArr);
    }, [itemsArr]);
    const items = decrypt(currentItemsArr);
    const user = auth?.user;
    const breadcrumbs = [
        ...(user.role === 'Admin'
            ? [
                  { title: 'Admin', href: '/admin' },
                  { title: 'Persediaan', href: '/admin/persediaan' },
              ]
            : [{ title: 'Persediaan', href: '/stok-barang' }]),
    ];
    const isAdmin = auth.user.role === 'Admin';
    const isOperator = auth.user.role === 'Operator';
    const [open, setOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [draftDialogOpen, setDraftDialogOpen] = useState(false);
    const [draftData, setDraftData] = useState<any>(null);

    const [searchNama, setSearchNama] = useState('');
    const [selectedKategori, setSelectedKategori] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const kategoriOptions = Array.from(new Set(items.data.map((item: InventoryItem) => item.kategori)));
    const handlePerPageChange = (value: number) => {
        setRowsPerPage(value); // trigger useEffect
    };

    const {
        data,
        setData,
        put: _put,
        processing,
    } = useForm({
        id_barang: 0,
        nama_barang: '',
        merk: '',
        kategori: '',
        stok_barang: 0,
        stok_booking: 0,
        stok_tersedia: 0,
    });
    const [rowsPerPage, setRowsPerPage] = useState(perPage ?? 10);

    const openModal = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        // Validasi: jika status barang adalah revisi atau draft, operator tidak bisa edit
        if (isOperator && ((item.flag_active === 0 && item.flag_ditolak === 0) || (item.flag_active === 1 && item.flag_revisi === 1))) {
            toast.error('Barang dengan status Draft atau Revisi tidak dapat diedit oleh operator.');
            return;
        }
        setSelectedItem(item);
        setData({
            nama_barang: item.nama_barang,
            merk: item.merk,
            kategori: item.kategori || '',
            stok_barang: item.stok_barang,
            stok_booking: item.stok_booking,
            stok_tersedia: item.stok_tersedia,
        });
        setOpen(true);
    };

    useEffect(() => {
        const delay = setTimeout(() => {
            const payload: any = {
                nama: searchNama,
                kategori: selectedKategori,
                per_page: rowsPerPage,
            };
            // Kirim filter status ke backend jika dipilih
            if (selectedStatus === 'aktif') {
                payload.flag_active = 1;
                payload.flag_revisi = 0;
            } else if (selectedStatus === 'draft') {
                payload.flag_active = 0;
                payload.flag_ditolak = 0;
            } else if (selectedStatus === 'revisi') {
                payload.flag_active = 1;
                payload.flag_revisi = 1;
            } else if (selectedStatus === 'ditolak') {
                payload.flag_ditolak = 1;
            }
            router.post(
                route('persediaan.index'),
                {
                    data: encrypt(payload),
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                },
            );
        }, 300);

        return () => clearTimeout(delay);
    }, [searchNama, selectedKategori, rowsPerPage, selectedStatus]);

    // Tambahkan fungsi untuk tambah barang
    const _handleTambahBarang = () => {
        router.get(route('persediaan.create'));
    };

    // Fungsi untuk menentukan status barang
    const getStatusBarang = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        if (item.flag_ditolak === 1) return 'Ditolak';
        if (item.flag_active === 0 && item.flag_ditolak === 0) return 'Draft';
        if (item.flag_active === 1 && item.flag_revisi === 1) return 'Revisi';
        if (item.flag_active === 1 && item.flag_revisi === 0) return 'Aktif';
        return '-';
    };

    // Filter data berdasarkan status barang
    const filterByStatus = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        if (!selectedStatus) return true;
        if (selectedStatus === 'aktif') return item.flag_active === 1 && item.flag_revisi === 0;
        if (selectedStatus === 'ditolak') return item.flag_ditolak === 1;
        if (selectedStatus === 'draft') return item.flag_active === 0 && item.flag_ditolak === 0;
        if (selectedStatus === 'revisi') return item.flag_active === 1 && item.flag_revisi === 1;
        return true;
    };

    const showStatusFilter = isAdmin || isOperator || auth.user.role === 'Verifikator';
    const showStatusColumn = isAdmin || isOperator || auth.user.role === 'Verifikator';

    // Fungsi untuk ambil data draft_stok_persediaan
    const fetchDraftData = useCallback(async (id_barang: number, nama_barang: string, merk: string) => {
        try {
            const params = new URLSearchParams({
                id_barang: String(id_barang),
                nama_barang,
                merk,
            });
            const res = await fetch(route('barang.draft_status') + `?${params.toString()}`);
            const data = await res.json();
            setDraftData(data);
        } catch (_err) {
            toast.error('Gagal mengambil data draft');
            setDraftData(null);
        }
    }, []);

    // Handler tombol Detail
    const handleShowDraftDetail = async (id_barang: number, nama_barang: string, merk: string) => {
        await fetchDraftData(id_barang, nama_barang, merk);
        setDraftDialogOpen(true);
    };

    // Handler aksi di dialog
    const handleVerifikasi = (id_barang: number) => {
        router.post(
            route('persediaan.verifikasi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Barang berhasil diverifikasi');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal verifikasi barang'),
            },
        );
    };

    const handleApproveRevisi = (id_barang: number) => {
        router.post(
            route('persediaan.approve_revisi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Revisi barang disetujui');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menyetujui revisi'),
            },
        );
    };
    const handleRejectTambah = (id_barang: number) => {
        router.post(
            route('persediaan.reject_tambah', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Tambah barang ditolak');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menolak revisi'),
            },
        );
    };

    const handleRejectRevisi = (id_barang: number) => {
        router.post(
            route('persediaan.reject_revisi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Revisi barang ditolak');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menolak revisi'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Stok Persediaan" />

            <div className="min-h-screen space-y-6 p-4">
                <h1 className="mb-4 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-3xl font-bold text-transparent">
                    <Package className="h-8 w-8 text-blue-600" />
                    Daftar Stok Barang Persediaan
                </h1>
                {/* Tombol tambah barang */}
                {(isAdmin || isOperator) && (
                    <div className="mb-4 flex justify-end">
                        <Button
                            asChild
                            className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-emerald-700 hover:shadow-xl"
                        >
                            <Link href="/admin/create">+ Tambah Barang</Link>
                        </Button>
                    </div>
                )}

                {/* Filter */}
                <div className="mb-4 flex flex-col gap-4 rounded-2xl border border-gray-200/50 bg-white p-4 shadow-sm backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between dark:border-zinc-700/50 dark:bg-zinc-800/50">
                    <Input
                        type="text"
                        placeholder="Cari nama barang..."
                        value={searchNama}
                        onChange={(e) => setSearchNama(e.target.value)}
                        className="max-w-sm rounded-xl border-2 border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-sm transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-600/50 dark:bg-zinc-900/50 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:ring-blue-800"
                    />

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="outline"
                                className="max-w-xs cursor-pointer justify-between rounded-xl border-2 border-gray-300 bg-white px-4 py-3 font-semibold text-gray-900 backdrop-blur-sm transition-all hover:bg-gray-50 dark:border-zinc-600/50 dark:bg-zinc-900/50 dark:text-zinc-100 dark:hover:bg-zinc-800"
                            >
                                {selectedKategori || '📁 Semua Kategori'}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-full sm:max-w-xs">
                            <DropdownMenuLabel>Pilih Kategori</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setSelectedKategori('')}>Semua Kategori</DropdownMenuItem>
                            {kategoriOptions.map((kategori) => (
                                <DropdownMenuItem key={String(kategori)} onClick={() => setSelectedKategori(String(kategori))}>
                                    {selectedKategori === String(kategori) && <CheckIcon className="ml-2 h-4 w-4" />}
                                    {String(kategori)}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* Filter Status Barang hanya untuk admin/operator/verifikator */}
                    {showStatusFilter && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="w-full cursor-pointer justify-between border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 sm:max-w-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                >
                                    <span className="flex items-center gap-2">
                                        <FileText className="h-4 w-4" />
                                        {statusOptions.find((opt) => opt.value === selectedStatus)?.label || 'Semua Status'}
                                    </span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-full sm:max-w-xs">
                                <DropdownMenuLabel>Status Barang</DropdownMenuLabel>
                                {statusOptions.map((opt) => (
                                    <DropdownMenuItem key={opt.value} onClick={() => setSelectedStatus(opt.value)}>
                                        {selectedStatus === opt.value && <CheckIcon className="ml-2 h-4 w-4" />}
                                        {opt.label}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    <div className="flex justify-end">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="max-w-xs cursor-pointer justify-between rounded-xl border-2 border-gray-300 bg-white px-4 py-3 font-semibold text-gray-900 backdrop-blur-sm transition-all hover:bg-gray-50 dark:border-zinc-600/50 dark:bg-zinc-900/50 dark:text-zinc-100 dark:hover:bg-zinc-800"
                                >
                                    <span className="flex items-center gap-2">
                                        <BarChart3 className="h-4 w-4" />
                                        {rowsPerPage} baris
                                    </span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-full sm:max-w-xs">
                                <DropdownMenuLabel>Jumlah Baris</DropdownMenuLabel>
                                {[10, 20, 50, 100].map((n) => (
                                    <DropdownMenuItem key={n} onClick={() => handlePerPageChange(n)}>
                                        {n} baris
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Tabel */}
                <div className="overflow-hidden rounded-2xl border border-gray-200/50 bg-white p-6 shadow-lg backdrop-blur-sm dark:border-zinc-700/50 dark:bg-zinc-800/50">
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead>
                                <tr className="bg-gradient-to-r from-blue-600 to-emerald-600 text-white">
                                    <th className="px-4 py-3 text-left text-sm font-bold">Nama Barang</th>
                                    <th className="px-4 py-3 text-left text-sm font-bold">Merk</th>
                                    <th className="px-4 py-3 text-left text-sm font-bold">Kategori</th>
                                    <th className="px-4 py-3 text-center text-sm font-bold">Jumlah Stok</th>
                                    <th className="px-4 py-3 text-center text-sm font-bold">Satuan</th>
                                    {showStatusColumn && <th className="px-4 py-3 text-center text-sm font-bold">Status Barang</th>}
                                    {(isAdmin || isOperator || auth.user.role === 'Verifikator') && (
                                        <th className="px-4 py-3 text-center text-sm font-bold">Aksi</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {items.data.length > 0 ? (
                                    items.data
                                        // Filter status barang sesuai pilihan
                                        .filter(filterByStatus)
                                        .map(
                                            (
                                                item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number },
                                                _idx: number,
                                            ) => (
                                                <tr
                                                    key={item.id_barang}
                                                    className="rounded-lg bg-white text-emerald-900 transition hover:bg-emerald-50 dark:bg-zinc-800 dark:text-gray-100 dark:hover:bg-zinc-700"
                                                >
                                                    <td className="px-4 py-2">{item.nama_barang}</td>
                                                    <td className="px-4 py-2">{item.merk}</td>
                                                    <td className="px-4 py-2">{item.kategori}</td>
                                                    <td className="px-4 py-2">{item.stok_tersedia}</td>
                                                    <td className="px-4 py-2">{item.satuan}</td>
                                                    {showStatusColumn && (
                                                        <td className="px-4 py-2">
                                                            <span
                                                                className={
                                                                    item.flag_ditolak === 1
                                                                        ? 'inline-block rounded bg-red-100 px-2 py-1 font-semibold text-red-800'
                                                                        : item.flag_active === 0
                                                                          ? 'inline-block rounded bg-yellow-100 px-2 py-1 font-semibold text-yellow-800'
                                                                          : item.flag_active === 1 && item.flag_revisi === 1
                                                                            ? 'inline-block rounded bg-red-100 px-2 py-1 font-semibold text-red-800'
                                                                            : item.flag_active === 1 && item.flag_revisi === 0
                                                                              ? 'inline-block rounded bg-green-100 px-2 py-1 font-semibold text-green-800'
                                                                              : ''
                                                                }
                                                            >
                                                                {getStatusBarang(item)}
                                                            </span>
                                                            {/* Status Baru sebagai span terpisah */}
                                                            {item.flag_active === 1 &&
                                                                item.flag_revisi === 0 &&
                                                                item.approved_at &&
                                                                (() => {
                                                                    const approved = new Date(item.approved_at);
                                                                    const now = new Date();
                                                                    const diffDays = (now.getTime() - approved.getTime()) / (1000 * 60 * 60 * 24);
                                                                    if (diffDays <= 7) {
                                                                        return (
                                                                            <span className="ml-2 inline-block rounded bg-blue-100 px-2 py-1 font-semibold text-blue-800">
                                                                                Baru
                                                                            </span>
                                                                        );
                                                                    }
                                                                    return null;
                                                                })()}
                                                        </td>
                                                    )}
                                                    {(isAdmin || isOperator || auth.user.role === 'Verifikator') && (
                                                        <td className="px-4 py-2">
                                                            {/* Tombol Detail untuk Verifikator jika status Draft/Revisi */}
                                                            {auth.user.role === 'Verifikator' &&
                                                                ((item.flag_active === 0 && item.flag_ditolak === 0) ||
                                                                    (item.flag_active === 1 && item.flag_revisi === 1)) && (
                                                                    <Button
                                                                        className="ml-2 cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 text-white hover:from-blue-700 hover:to-emerald-700"
                                                                        size="sm"
                                                                        onClick={() =>
                                                                            handleShowDraftDetail(item.id_barang, item.nama_barang, item.merk)
                                                                        }
                                                                    >
                                                                        Lihat Detail
                                                                    </Button>
                                                                )}

                                                            {/* Tombol Edit untuk Operator pada data status_ditolak=1 dan status_draft=5 */}
                                                            {isOperator && item.flag_ditolak === 1 && item.status_draft === 5 && (
                                                                <Button
                                                                    className="ml-2 cursor-pointer rounded-lg bg-yellow-700 text-white dark:bg-yellow-800"
                                                                    size="sm"
                                                                    onClick={() => openModal(item)}
                                                                >
                                                                    Edit
                                                                </Button>
                                                            )}
                                                        </td>
                                                    )}
                                                </tr>
                                            ),
                                        )
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={
                                                isAdmin || isOperator
                                                    ? showStatusColumn
                                                        ? 7
                                                        : 6
                                                    : auth.user.role === 'Verifikator'
                                                      ? showStatusColumn
                                                          ? 7
                                                          : 6
                                                      : 6
                                            }
                                            className="px-4 py-6 text-center text-muted-foreground"
                                        >
                                            Tidak ada data persediaan yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {items.links.length > 0 && (
                        <div className="mt-6 flex flex-wrap justify-center gap-2">
                            {items.links.map((link_pagination: any, idx: number) => {
                                const isActive = link_pagination.active;
                                const isDisabled = !link_pagination.url;
                                return (
                                    <Button
                                        key={idx}
                                        variant={isActive ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={isDisabled}
                                        className={`cursor-pointer rounded-lg border px-4 py-2 font-semibold transition-all duration-150 ${
                                            isActive
                                                ? 'border-sky-950 bg-sky-950 text-white dark:border-blue-700 dark:bg-blue-700'
                                                : 'border-sky-950 bg-green-50 text-sky-950 hover:bg-emerald-200 hover:text-sky-950 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-emerald-700 dark:hover:text-white'
                                        }`}
                                        onClick={() => {
                                            if (link_pagination.url) {
                                                const searchParams = new URLSearchParams(link_pagination.url.split('?')[1]);
                                                const page = parseInt(searchParams.get('page') ?? '1', 10);
                                                router.post(
                                                    route('persediaan.index'),
                                                    {
                                                        data: encrypt({
                                                            nama: searchNama,
                                                            kategori: selectedKategori,
                                                            per_page: rowsPerPage,
                                                            page,
                                                        }),
                                                    },
                                                    {
                                                        preserveState: true,
                                                        preserveScroll: true,
                                                        onSuccess: (response: any) => {
                                                            if (response?.props?.itemsArr && typeof response.props.itemsArr === 'string') {
                                                                setCurrentItemsArr(response.props.itemsArr);
                                                            }
                                                        },
                                                    },
                                                );
                                            }
                                        }}
                                        dangerouslySetInnerHTML={{ __html: link_pagination.label }}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Edit */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-2xl font-bold text-transparent">
                            <FolderOpenDot /> Update Metadata Barang
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-zinc-100">Kodefikasi Barang</label>
                            <Input
                                type="text"
                                value={selectedItem?.kodefikasi_barang || ''}
                                readOnly
                                className="rounded-xl border-2 border-gray-300/50 bg-gray-100 text-gray-700 dark:border-gray-600/50 dark:bg-gray-700 dark:text-gray-300"
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-zinc-100">Nama Barang</label>
                            <Input
                                type="text"
                                value={data.nama_barang}
                                onChange={(e) => setData('nama_barang', e.target.value)}
                                className="rounded-xl border-2 border-gray-300 bg-white px-4 py-3 backdrop-blur-sm transition-all focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:border-zinc-600/50 dark:bg-zinc-900/50 dark:focus:ring-amber-800"
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-zinc-100">Merk</label>
                            <Input
                                type="text"
                                value={data.merk}
                                onChange={(e) => setData('merk', e.target.value)}
                                className="rounded-xl border-2 border-gray-300 bg-white px-4 py-3 backdrop-blur-sm transition-all focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:border-zinc-600/50 dark:bg-zinc-900/50 dark:focus:ring-amber-800"
                            />
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-zinc-100">Kategori</label>
                            <Select value={data.kategori || selectedItem?.kategori || ''} onValueChange={(value) => setData('kategori', value)}>
                                <SelectTrigger className="rounded-xl border-2 border-gray-300 bg-white dark:border-zinc-600/50 dark:bg-zinc-900/50">
                                    <SelectValue placeholder="Pilih Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ATK">ATK</SelectItem>
                                    <SelectItem value="ARK">ARK</SelectItem>
                                    <SelectItem value="Komputer Supplies">Komputer Supplies</SelectItem>
                                    <SelectItem value="Lainnya">Lainnya</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {selectedItem?.status_draft === 5 && (
                            <div>
                                <label className="text-sm font-medium text-sky-950 dark:text-zinc-200">Stok Barang</label>
                                <Input
                                    type="text"
                                    value={data.stok_barang === 0 ? 0 : String(data.stok_barang)}
                                    onChange={(e) => {
                                        let val = e.target.value;
                                        // Jika kosong, set kosong
                                        if (val === '') {
                                            setData('stok_barang', 0);
                                            return;
                                        }
                                        // Hilangkan leading zero
                                        val = val.replace(/^0+(\d+)/, '$1');
                                        // Jika hasil bukan angka, set kosong
                                        if (!/^\d+$/.test(val)) {
                                            setData('stok_barang', 0);
                                        } else {
                                            setData('stok_barang', Number(val));
                                        }
                                    }}
                                    className="rounded-xl border-2 border-gray-300/50 bg-white px-4 py-3 backdrop-blur-sm transition-all focus:border-amber-500 focus:ring-2 focus:ring-amber-200 dark:border-gray-600/50 dark:bg-zinc-900/50 dark:focus:ring-amber-800"
                                />
                            </div>
                        )}

                        {!confirming ? (
                            <Button
                                onClick={() => setConfirming(true)}
                                className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:from-amber-700 hover:to-orange-700 hover:shadow-xl"
                            >
                                <span className="flex items-center gap-2">
                                    <Check className="h-6 w-6 text-emerald-600" />
                                    Konfirmasi Perubahan
                                </span>
                            </Button>
                        ) : (
                            <div className="space-y-3 border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                    Yakin ingin mengubah metadata barang <strong>{selectedItem?.nama_barang}</strong>?
                                </p>
                                <div className="flex justify-end gap-3">
                                    <Button
                                        variant="outline"
                                        onClick={() => setConfirming(false)}
                                        className="cursor-pointer rounded-xl border-2 px-6 py-2.5 font-semibold transition-all duration-200 hover:bg-gray-50 dark:hover:bg-zinc-800"
                                    >
                                        Batal
                                    </Button>
                                    <Button
                                        className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-2.5 font-semibold text-white shadow-lg transition-all hover:from-amber-700 hover:to-orange-700 hover:shadow-xl"
                                        onClick={handleSubmit}
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <span className="flex items-center gap-2">
                                                <Clock className="h-4 w-4 animate-spin" />
                                                Sedang melakukan...
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-2">
                                                <Check className="h-4 w-4" />
                                                Ya, update
                                            </span>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Detail Draft Barang */}
            <Dialog open={draftDialogOpen} onOpenChange={setDraftDialogOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            <span className="flex items-center gap-2">
                                <FileEdit className="h-6 w-6 text-amber-600" />
                                Detail Draft Barang
                            </span>
                        </DialogTitle>
                    </DialogHeader>
                    {draftData ? (
                        <div className="space-y-4">
                            <table className="w-full border-collapse text-sm">
                                <tbody>
                                    <tr className="border-b border-gray-200/50 dark:border-zinc-700/50">
                                        <td className="py-2 font-semibold text-gray-900 dark:text-zinc-100">Nama Barang</td>
                                        <td className="py-2 text-gray-700 dark:text-zinc-300">{draftData.nama_barang}</td>
                                    </tr>
                                    <tr className="border-b border-gray-200/50 dark:border-zinc-700/50">
                                        <td className="py-2 font-semibold text-gray-900 dark:text-zinc-100">Merk</td>
                                        <td className="py-2 text-gray-700 dark:text-zinc-300">{draftData.merk}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Kategori</td>
                                        <td>{draftData.kategori}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Satuan</td>
                                        <td>{draftData.satuan}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Jumlah Barang</td>
                                        <td>{draftData.jumlah_barang}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Status Draft</td>
                                        <td>
                                            {draftData.status_draft === 1
                                                ? 'Draft'
                                                : draftData.status_draft === 2
                                                  ? 'Verified'
                                                  : draftData.status_draft === 3
                                                    ? 'Approve Revisi'
                                                    : draftData.status_draft === 4
                                                      ? 'Tolak Revisi'
                                                      : '-'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            {/* Tombol aksi di dalam dialog sesuai status draft */}
                            <div className="flex gap-2">
                                {/* Tombol Verifikasi hanya jika flag_active = 0 */}
                                {draftData.flag_active === 0 && (
                                    <Button
                                        className="cursor-pointer rounded bg-gradient-to-r from-blue-600 to-emerald-600 px-3 py-1 text-white hover:from-blue-700 hover:to-emerald-700"
                                        size="sm"
                                        onClick={() => handleVerifikasi(draftData.id_barang)}
                                    >
                                        Verifikasi
                                    </Button>
                                )}
                                {/* Tombol Approve hanya jika flag_active = 1 dan flag_revisi = 1 */}
                                {draftData.flag_active === 1 && draftData.flag_revisi === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-600"
                                        size="sm"
                                        onClick={() => handleApproveRevisi(draftData.id_barang)}
                                    >
                                        Setujui
                                    </Button>
                                )}
                                {/* Tombol Tolak pengajuan awal hanya jika flag_active = 0 dan status_draft = 1 */}
                                {draftData.flag_active === 0 && draftData.status_draft === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-red-700 px-3 py-1 text-white hover:bg-red-600"
                                        size="sm"
                                        onClick={() => handleRejectTambah(draftData.id_barang)}
                                    >
                                        Tolak Pengajuan
                                    </Button>
                                )}
                                {/* Tombol Tolak revisi hanya jika flag_active = 1 dan flag_revisi = 1 */}
                                {draftData.flag_active === 1 && draftData.flag_revisi === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-red-700 px-3 py-1 text-white hover:bg-red-600"
                                        size="sm"
                                        onClick={() => handleRejectRevisi(draftData.id_barang)}
                                    >
                                        Tolak Revisi
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="py-4 text-center">Tidak ada data draft barang.</div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
