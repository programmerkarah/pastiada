import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { PageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Camera, Eye, Package, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

interface Item {
    nama_barang: string;
    merk: string;
    satuan: string;
    stok_tersedia: number;
    status?: string;
    jumlah_booking: number;
}

type FormData = {
    nomor_surat: number;
    bulan_nomor_surat: number;
    tahun_nomor_surat: number;
    status: string;
    items: Item[];
};

const TABLE_COLUMNS = [
    { key: 'no', label: '#' },
    { key: 'nama_barang', label: 'Nama Barang' },
    { key: 'merk', label: 'Merk' },
    { key: 'satuan', label: 'Satuan' },
    { key: 'stok_tersedia', label: 'Stok Tersedia' },
    { key: 'jumlah_booking', label: 'Jumlah' },
    { key: 'aksi', label: 'Aksi' },
];

interface FormPermintaanProps extends PageProps {
    permintaan?: any;
}

export default function FormPermintaan({ permintaan }: FormPermintaanProps) {
    // Fungsi enkripsi sederhana (base64)
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }
    const user = usePage<PageProps>().props.auth?.user;
    const isUser = user?.role === 'User';

    // Deklarasi error dan success hanya sekali di sini
    const { error, success } = usePage().props as { error?: string; success?: string };

    useEffect(() => {
        if (user?.role !== 'User') {
            router.get('/permintaan');
        }
    }, [user]);

    // Ubah initialItems agar kosong jika permintaan baru
    const initialItems =
        permintaan?.items?.map((item: any) => ({
            nama_barang: item.barang?.nama_barang || '',
            status: item.barang?.status || '',
            merk: item.barang?.merk || '',
            stok_tersedia: item.barang?.stok_tersedia || 0,
            satuan: item.barang?.satuan || '',
            jumlah_booking: Number(item.jumlah_booking || 0),
        })) || [];

    const [items, setItems] = useState<Item[]>(initialItems);
    const [showBarangDialog, setShowBarangDialog] = useState(false);
    const [barangList, setBarangList] = useState<any[]>([]);
    const [barangFilter, setBarangFilter] = useState('');
    const [loadingBarang, setLoadingBarang] = useState(false);
    const [viewFotoOpen, setViewFotoOpen] = useState(false);
    const [viewFotoBarang, setViewFotoBarang] = useState<any>(null);

    const {
        data,
        setData,
        post: _post,
        processing,
        errors: _errors,
    } = useForm<FormData>({
        nomor_surat: permintaan?.nomor_surat || 0,
        bulan_nomor_surat: permintaan?.created_at ? permintaan.created_at.substring(0, 10) : 0,
        tahun_nomor_surat: permintaan?.created_at ? permintaan.created_at.substring(0, 10) : 0,
        status: permintaan?.status || '',
        items: initialItems,
    });

    useEffect(() => {
        if (permintaan) {
            setData('nomor_surat', permintaan.nomor_surat || 0);
            setData('bulan_nomor_surat', permintaan.created_at ? permintaan.created_at.substring(0, 10) : 0);
            setData('tahun_nomor_surat', permintaan.created_at ? permintaan.created_at.substring(0, 10) : 0);
            setData('items', initialItems);
            setItems(initialItems);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [permintaan]);

    const handleSaveDraft = (e: FormEvent) => {
        e.preventDefault();
        if (permintaan?.id) {
            router.put(
                route('permintaan.update', permintaan.id),
                { data: encrypt({ ...data, status: 'Draft' }) },
                {
                    onSuccess: () => toast.success('Draft berhasil diperbarui', { duration: 800 }),
                    onError: (errors) => toast.error(errors.error || 'Gagal memperbarui draft', { duration: 5000 }),
                },
            );
        } else {
            router.post(
                route('permintaan.saveDraft'),
                {
                    data: encrypt({ ...data, status: 'Draft' }),
                },
                {
                    onSuccess: () => toast.success('Draft berhasil disimpan', { duration: 800 }),
                    onError: (errors) => toast.error(errors.error || 'Gagal menyimpan draft', { duration: 5000 }),
                },
            );
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (permintaan?.id && (permintaan?.status === 'Draft' || permintaan?.status === 'Ditolak')) {
            setData('status', 'Submit');
            router.put(
                route('permintaan.update', permintaan.id),
                {
                    data: encrypt({ ...data, status: 'Submit' }),
                },
                {
                    onSuccess: () => toast.success('Permintaan berhasil diperbarui dan dikirim', { duration: 800 }),
                    onError: (errors) => toast.error(errors.error || 'Gagal mengirim permintaan', { duration: 5000 }),
                },
            );
        } else {
            // Pastikan data yang dikirim sudah terenkripsi
            router.post(
                route('permintaan.store'),
                {
                    data: encrypt({ ...data, status: 'Submit' }),
                },
                {
                    onSuccess: () => toast.success('Permintaan berhasil disimpan kepada Operator', { duration: 800 }),
                    onError: (errors) => toast.error(errors.error || 'Gagal menyimpan draft', { duration: 5000 }),
                },
            );
        }
    };

    const removeItem = (idx: number) => {
        const newItems = items.filter((_, i) => i !== idx);
        setItems(newItems);
        setData('items', newItems);
    };

    const breadcrumbs = [
        { title: 'Persediaan', href: route('persediaan.index') },
        { title: 'Form Permintaan', href: route('permintaan.index') },
        { title: 'Buat Permintaan', href: route('permintaan.create') },
    ];

    useEffect(() => {
        if (error) {
            toast.error(error, { duration: 800 });
        } else if (success) {
            toast.success(success, { duration: 800 });
        }
    }, [error, success]);

    // Dinamis: render cell berdasarkan kolom
    const renderCell = (col: (typeof TABLE_COLUMNS)[number], item: Item, idx: number) => {
        switch (col.key) {
            case 'no':
                return (
                    <td key={`no-${idx}`} className="rounded-l-lg px-4 py-2 text-center align-middle">
                        {idx + 1}
                    </td>
                );
            case 'nama_barang':
                return (
                    <td key={`nama_barang-${idx}`} className="px-4 py-2 align-middle">
                        <Input
                            value={item.nama_barang}
                            disabled
                            readOnly
                            className="rounded-md border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                        />
                    </td>
                );
            case 'merk':
                return (
                    <td key={`merk-${idx}`} className="px-4 py-2 align-middle">
                        <Input
                            value={item.merk}
                            disabled
                            readOnly
                            className="rounded-md border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                        />
                    </td>
                );
            case 'satuan':
                return (
                    <td key={`satuan-${idx}`} className="px-4 py-2 align-middle">
                        <Input
                            value={item.satuan}
                            disabled
                            className="rounded-md border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                        />
                    </td>
                );
            case 'stok_tersedia':
                return (
                    <td key={`stok_tersedia-${idx}`} className="px-4 py-2 align-middle">
                        <Input
                            value={item.stok_tersedia}
                            disabled
                            className="rounded-md border border-gray-300 bg-white px-3 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                        />
                    </td>
                );
            case 'jumlah_booking':
                return (
                    <td key={`jumlah_booking-${idx}`} className="px-4 py-2 align-middle">
                        <Input
                            type="number"
                            min={1}
                            max={item.stok_tersedia}
                            value={item.jumlah_booking === 0 ? '0' : String(item.jumlah_booking)}
                            placeholder="Jumlah"
                            className="rounded-md border border-gray-300 bg-white px-3 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                            onChange={(e) => {
                                const val = e.target.value;
                                let jumlah = 0;
                                if (val === '') {
                                    jumlah = 0;
                                } else if (/^\d+$/.test(val) && parseInt(val) >= 1) {
                                    jumlah = parseInt(val);
                                    if (jumlah > item.stok_tersedia) jumlah = item.stok_tersedia;
                                }
                                const newItems = items.map((itm, i) => (i === idx ? { ...itm, jumlah_booking: jumlah } : itm));
                                setItems(newItems);
                                setData('items', newItems);
                            }}
                        />
                    </td>
                );
            case 'aksi':
                return (
                    <td key={`aksi-${idx}`} className="rounded-r-lg px-4 py-2 text-center align-middle">
                        {isUser && (
                            <Button
                                type="button"
                                variant="destructive"
                                className="cursor-pointer rounded-md bg-red-400 px-4 font-semibold text-white shadow transition hover:bg-red-500 dark:bg-red-600 dark:hover:bg-red-700"
                                onClick={() => removeItem(idx)}
                            >
                                Hapus
                            </Button>
                        )}
                    </td>
                );
            default:
                return null;
        }
    };
    // Fetch daftar barang stok_persediaan (flag_active=1, flag_revisi=0, stok_tersedia>0)
    const fetchBarangList = async () => {
        setLoadingBarang(true);
        try {
            const res = await fetch(route('persediaan.daftar_barang') + `?filter=${encodeURIComponent(barangFilter)}`);
            const data = await res.json();
            console.log(data);
            const decrypted = JSON.parse(atob(data.data));
            setBarangList(decrypted);
        } catch {
            setBarangList([]);
        }
        setLoadingBarang(false);
    };

    useEffect(() => {
        if (showBarangDialog) fetchBarangList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showBarangDialog, barangFilter]);

    // Handler pilih barang dari dialog
    const handlePilihBarang = (barang: any) => {
        const newItem = {
            nama_barang: barang.nama_barang,
            nomor: barang.nomor || '',
            merk: barang.merk,
            satuan: barang.satuan,
            stok_tersedia: barang.stok_tersedia,
            jumlah_booking: 1,
        };
        const updatedItems = [...items, newItem];
        setItems(updatedItems);
        setData('items', updatedItems);
        // Modal tetap terbuka agar user bisa memilih lebih dari 1 barang
    };

    // Handler untuk buka modal view foto
    const handleOpenViewFoto = (barang: any) => {
        setViewFotoBarang(barang);
        setViewFotoOpen(true);
    };

    // Filter barangList agar barang yang sudah dipilih tidak muncul lagi di dialog
    const barangListFiltered = barangList.filter(
        (barang) => !items.some((item) => item.nama_barang === barang.nama_barang && item.merk === barang.merk),
    );

    // Pagination state
    const [page, setPage] = useState(1);
    const rowsPerPage = 8;

    // Hitung data yang ditampilkan pada halaman aktif
    const paginatedItems = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        return items.slice(start, start + rowsPerPage);
    }, [items, page]);

    // Hitung jumlah halaman
    const totalPages = Math.ceil(items.length / rowsPerPage);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Permintaan" />

            <PageHeader icon={Package} title="Form Permintaan Barang" description="Buat permintaan barang baru untuk persediaan" />

            <form className="space-y-6">
                {/* Tabel Permintaan Barang */}
                <div className="glass-card bubble-shadow overflow-hidden rounded-xl border border-white/30 dark:border-white/10">
                    <div className="glass-strong flex items-center justify-between border-b border-white/20 px-6 py-4 dark:border-white/10">
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Daftar Barang</h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                {items.length > 0 ? `${items.length} item dipilih` : 'Belum ada item dipilih'}
                            </p>
                        </div>
                        <Button
                            type="button"
                            className="bubble-shadow cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 px-4 py-2 font-medium text-white transition-all hover:from-blue-700 hover:to-emerald-700"
                            onClick={() => setShowBarangDialog(true)}
                        >
                            + Tambah Barang
                        </Button>
                    </div>

                    <div className="custom-scrollbar overflow-x-auto">
                        <div className="max-h-[600px] overflow-y-auto">
                            <table className="w-full min-w-[700px] border-separate border-spacing-y-1">
                                <thead>
                                    <tr className="glass-strong text-gray-900 dark:text-gray-100">
                                        {TABLE_COLUMNS.map((col, idx) => (
                                            <th
                                                key={col.key || `col-${idx}`}
                                                className={`px-2 py-2 text-xs font-bold md:text-base ${idx === 0 ? 'rounded-tl-xl' : ''} ${idx === TABLE_COLUMNS.length - 1 ? 'rounded-tr-xl' : ''}`}
                                            >
                                                {col.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={TABLE_COLUMNS.length}
                                                className="py-8 text-center text-xs text-gray-400 md:text-base dark:text-gray-500"
                                            >
                                                Silakan tekan tombol <strong>Tambah Barang</strong> untuk mengisi permintaan.
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedItems.map((item, idx) => (
                                            <tr
                                                key={idx + (page - 1) * rowsPerPage}
                                                className="rounded-lg border border-white/20 bg-white/50 text-xs transition hover:bg-white/70 md:text-base dark:border-white/10 dark:bg-white/5 dark:text-gray-100 dark:hover:bg-white/10"
                                            >
                                                {TABLE_COLUMNS.map((col) => renderCell(col, item, idx + (page - 1) * rowsPerPage))}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {items.length > rowsPerPage && (
                        <div className="flex items-center justify-end gap-2 px-6 pb-4">
                            <Button
                                type="button"
                                className="cursor-pointer px-3 py-1 text-sm"
                                disabled={page === 1}
                                onClick={() => setPage(page - 1)}
                            >
                                &lt;
                            </Button>
                            <span className="px-2 text-sm text-gray-600 dark:text-gray-400">
                                Halaman {page} dari {totalPages}
                            </span>
                            <Button
                                type="button"
                                className="cursor-pointer px-3 py-1 text-sm"
                                disabled={page === totalPages}
                                onClick={() => setPage(page + 1)}
                            >
                                &gt;
                            </Button>
                        </div>
                    )}
                </div>

                {/* Form Footer */}
                {isUser && (
                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="flex flex-col justify-end gap-3 sm:flex-row">
                            <Button
                                className="cursor-pointer rounded-lg bg-amber-500 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-amber-600 hover:shadow-md dark:bg-amber-600 dark:hover:bg-amber-700"
                                type="button"
                                disabled={processing}
                                onClick={handleSaveDraft}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan Permintaan'}
                            </Button>
                            <Button
                                className="cursor-pointer rounded-lg bg-blue-600 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md"
                                type="button"
                                disabled={processing}
                                onClick={handleSubmit}
                            >
                                {processing ? 'Mengirim...' : 'Kirim Permintaan'}
                            </Button>
                        </div>
                    </div>
                )}
            </form>

            {/* Dialog Daftar Barang */}
            <Dialog open={showBarangDialog} onOpenChange={setShowBarangDialog}>
                <DialogContent
                    className="max-h-[90vh] overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95"
                    style={{ width: '1200px', maxWidth: '98vw', minHeight: '500px' }}
                >
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            Pilih Barang dari Stok Persediaan
                        </DialogTitle>
                    </DialogHeader>
                    <Input
                        type="text"
                        placeholder="Cari nama/merk barang..."
                        value={barangFilter}
                        onChange={(e) => setBarangFilter(e.target.value)}
                        className="mb-4 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-blue-500 dark:focus:ring-blue-800/50"
                    />
                    <div className="custom-scrollbar max-h-[420px] overflow-x-auto overflow-y-auto rounded-2xl border border-gray-200/50 bg-white shadow-inner dark:border-zinc-700/50 dark:bg-gradient-to-br dark:from-zinc-900/50 dark:to-zinc-800">
                        <table className="w-full min-w-[600px] table-auto text-sm">
                            <thead className="sticky top-0 z-10">
                                <tr className="bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow-md">
                                    <th className="rounded-tl-2xl px-4 py-3.5 text-left font-bold whitespace-nowrap">Nama Barang</th>
                                    <th className="px-4 py-3.5 text-left font-bold whitespace-nowrap">Merk</th>
                                    <th className="px-4 py-3.5 text-left font-bold whitespace-nowrap">Satuan</th>
                                    <th className="px-4 py-3.5 text-center font-bold whitespace-nowrap">Stok Tersedia</th>
                                    <th className="rounded-tr-2xl px-4 py-3.5 text-center font-bold whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loadingBarang ? (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
                                                <span className="font-medium text-gray-500 dark:text-zinc-400">Memuat data barang...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : barangListFiltered.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center">
                                            <div className="flex flex-col items-center gap-3">
                                                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 dark:bg-zinc-700">
                                                    <Package className="h-8 w-8 text-gray-400" />
                                                </div>
                                                <span className="font-medium text-gray-500 dark:text-zinc-400">Tidak ada barang tersedia</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    barangListFiltered.map((barang) => (
                                        <tr
                                            key={barang.id_barang}
                                            className="group border-b border-gray-200/50 transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-emerald-50/50 dark:border-zinc-700/50 dark:hover:from-blue-900/20 dark:hover:to-emerald-900/20"
                                        >
                                            <td className="px-4 py-3 font-medium whitespace-nowrap text-gray-900 dark:text-zinc-100">
                                                {barang.nama_barang}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-700 dark:text-zinc-300">{barang.merk}</td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className="inline-flex items-center rounded-lg bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                    {barang.satuan}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center whitespace-nowrap">
                                                <span className="inline-flex items-center rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm">
                                                    {barang.stok_tersedia}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-center whitespace-nowrap">
                                                <div className="flex items-center justify-center gap-2">
                                                    {barang.foto_barang && (
                                                        <Button
                                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-cyan-600 hover:to-cyan-700 hover:shadow-lg"
                                                            size="sm"
                                                            onClick={() => handleOpenViewFoto(barang)}
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                            Lihat
                                                        </Button>
                                                    )}
                                                    <Button
                                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-blue-700 hover:to-emerald-700 hover:shadow-lg"
                                                        size="sm"
                                                        onClick={() => handlePilihBarang(barang)}
                                                    >
                                                        Pilih Barang
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex justify-end border-t border-gray-200/50 pt-6 dark:border-zinc-700/50">
                        <Button
                            type="button"
                            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-700 shadow-md transition-all duration-200 hover:bg-gray-300 hover:shadow-lg dark:bg-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-600"
                            onClick={() => setShowBarangDialog(false)}
                        >
                            Tutup
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Modal View Foto Barang */}
            <Dialog open={viewFotoOpen} onOpenChange={setViewFotoOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-clip-text text-2xl font-bold text-transparent">
                            <Camera className="mr-2 inline h-6 w-6" /> Foto Barang
                        </DialogTitle>
                    </DialogHeader>

                    {viewFotoBarang && (
                        <div className="space-y-6 pt-2">
                            {/* Informasi Barang */}
                            <div className="rounded-2xl border border-gray-200/50 bg-white p-5 backdrop-blur-sm dark:border-zinc-700/50 dark:bg-gradient-to-br dark:from-zinc-800/80 dark:to-zinc-700/80">
                                <div className="space-y-3">
                                    <div>
                                        <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">
                                            Nama Barang
                                        </p>
                                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{viewFotoBarang.nama_barang}</p>
                                    </div>
                                    {viewFotoBarang.merk && (
                                        <div>
                                            <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">Merk</p>
                                            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">{viewFotoBarang.merk}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Foto Barang */}
                            {viewFotoBarang.foto_barang && (
                                <div className="space-y-3">
                                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Foto Produk:</p>
                                    <div className="relative overflow-hidden rounded-2xl border-2 border-gray-200/50 bg-white p-4 shadow-lg dark:border-zinc-700/50 dark:bg-gradient-to-br dark:from-zinc-900 dark:to-zinc-800">
                                        <img
                                            src={`/storage/${viewFotoBarang.foto_barang}`}
                                            alt={viewFotoBarang.nama_barang}
                                            className="h-96 w-full rounded-xl object-contain"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Tombol Tutup */}
                            <div className="flex justify-end border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                                <Button
                                    className="cursor-pointer rounded-xl bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-3 font-semibold text-white shadow-md transition-all duration-200 hover:from-gray-700 hover:to-gray-800 hover:shadow-lg"
                                    onClick={() => setViewFotoOpen(false)}
                                >
                                    <X className="mr-2 h-5 w-5" />
                                    Tutup
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
