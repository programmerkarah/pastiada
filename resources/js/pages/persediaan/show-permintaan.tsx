import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Check, Clock, FileEdit, MessageCircleX, Package, Printer, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

function getTableColumns(permintaanArr: any) {
    const baseColumns = [
        { key: 'no', label: 'No' },
        { key: 'nama_barang', label: 'Nama Barang' },
        { key: 'stok_tersedia', label: 'Stok Tersedia' },
        { key: 'jumlah_booking', label: 'Jumlah Booking' },
    ];
    if (permintaanArr?.status === 'Approved' || (permintaanArr?.isOperator && permintaanArr?.status === 'Submit')) {
        baseColumns.push({ key: 'jumlah_disetujui', label: 'Jumlah Disetujui' });
        baseColumns.push({ key: 'stok_final', label: 'Stok Barang Final' });
    }
    baseColumns.push({ key: 'satuan', label: 'Satuan' });
    return baseColumns;
}

export default function ShowPermintaan({ permintaan }: { permintaan: string }) {
    // Fungsi enkripsi sederhana (base64)
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }
    function decrypt(obj: any) {
        return JSON.parse(atob(obj));
    }

    const permintaanArr = decrypt(permintaan);
    const user = (usePage().props as any).auth?.user;
    const isOperator = user?.role === 'Operator';
    const isUser = user?.role === 'User';

    permintaanArr.isOperator = isOperator;
    permintaanArr.isUser = isUser;
    // Operator hanya bisa edit jika status bukan 'Draft'
    const canEdit = isOperator && permintaanArr.status == 'Submit';

    const breadcrumbs = [
        { title: 'Persediaan', href: '/stok-barang' },
        { title: 'Daftar Permintaan', href: '/permintaan' },
        { title: 'Detail Permintaan', href: '#' },
    ];

    // State untuk penyesuaian jumlah disetujui
    const [approved, setApproved] = useState(
        permintaanArr.items?.map((item: any) => ({
            id_booking: item.id_booking,
            jumlah_disetujui: item.jumlah_disetujui ?? item.jumlah_booking,
        })) || [],
    );

    const handleApprovedChange = (id_booking: number, value: number) => {
        setApproved((approved: any) => approved.map((item: any) => (item.id_booking === id_booking ? { ...item, jumlah_disetujui: value } : item)));
    };

    const handleSave = () => {
        router.post(
            route('permintaan.adjust', encrypt(permintaanArr.id)),
            { data: encrypt({ items: approved }) },
            {
                onSuccess: () => {
                    toast.success('Permintaan berhasil disimpan', { duration: 5000 });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal menyimpan permintaan', { duration: 5000 });
                },
            },
        );
    };

    // Cek status permintaan
    const _isApproved = permintaanArr.operator_approved_by || permintaanArr.status === 'Approved' || permintaanArr.status === 'Disetujui';

    // Format tanggal menjadi dd-mm-YYYY
    const formattedTanggal = permintaanArr.created_at ? dayjs(permintaanArr.created_at).format('DD-MM-YYYY') : '-';

    // Dinamis: render cell berdasarkan kolom
    const renderCell = (col: any, item: any, idx: number) => {
        const jumlahDisetujui =
            approved?.find((a: any) => a.id_booking === item.id_booking)?.jumlah_disetujui ?? item.jumlah_disetujui ?? item.jumlah_booking;

        // Hitung stok tersedia - untuk operator tampilkan stok barang real
        const isApproved = permintaanArr.status === 'Approved' || permintaanArr.status === 'Disetujui';
        const isDraft = permintaanArr.status === 'Draft';
        const isSubmit = permintaanArr.status === 'Submit';

        let stokTersedia;
        if (isApproved) {
            // Untuk form yang sudah approved: gunakan snapshot atau fallback
            if (item.stok_tersedia_snapshot !== null && item.stok_tersedia_snapshot !== undefined) {
                stokTersedia = item.stok_tersedia_snapshot;
            } else {
                stokTersedia = (item.jumlah_akhir ?? 0) + (item.jumlah_disetujui ?? item.jumlah_booking ?? 0);
            }
        } else if (isSubmit && permintaanArr.isOperator) {
            // Untuk operator yang sedang review form Submit: tampilkan stok barang real saat ini
            stokTersedia = item.barang?.stok_barang ?? 0;
        } else if (isSubmit) {
            // Untuk user yang melihat form Submit miliknya: tampilkan snapshot historis
            if (item.stok_tersedia_snapshot !== null && item.stok_tersedia_snapshot !== undefined) {
                stokTersedia = item.stok_tersedia_snapshot;
            } else {
                const currentStok = item.barang?.stok_tersedia ?? 0;
                stokTersedia = currentStok + (item.jumlah_booking || 0);
            }
        } else if (isDraft) {
            // Untuk Draft (belum booking): tampilkan stok tersedia saat ini
            stokTersedia = item.barang?.stok_tersedia ?? 0;
        } else {
            // Fallback
            stokTersedia = item.barang?.stok_barang ?? 0;
        }

        // Stok final adalah stok barang setelah permintaan diproses
        const stokBarangFinal = isApproved ? (item.jumlah_akhir ?? 0) : (item.barang?.stok_barang ?? 0) - (jumlahDisetujui || 0);

        switch (col.key) {
            case 'no':
                return <td className="rounded-l-lg px-4 py-3 text-center">{idx + 1}</td>;
            case 'nama_barang':
                return <td className="px-4 py-3">{item.barang?.nama_barang}</td>;
            case 'stok_tersedia':
                return <td className="px-4 py-3">{stokTersedia}</td>;
            case 'jumlah_booking':
                return <td className="px-4 py-3">{item.jumlah_booking}</td>;
            case 'jumlah_disetujui':
                return (
                    <td className="px-4 py-3">
                        {canEdit ? (
                            <Input
                                type="number"
                                min={0}
                                value={jumlahDisetujui < 0 ? '0' : String(jumlahDisetujui).replace(/^0+(\d)/, '$1')}
                                onChange={(e) => {
                                    let val = e.target.value;
                                    // Minimal 0, tidak boleh negatif
                                    if (Number(val) < 0 || val === '') val = '0';
                                    handleApprovedChange(item.id_booking, Number(val));
                                }}
                                className="rounded-xl border-2 border-emerald-500/50 bg-white px-4 py-2 font-semibold text-emerald-700 backdrop-blur-sm transition-all focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 dark:border-emerald-600/50 dark:bg-zinc-900/50 dark:text-emerald-300 dark:focus:ring-emerald-800"
                            />
                        ) : (
                            <span className="inline-flex items-center rounded-lg bg-emerald-100 px-3 py-1 font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                {jumlahDisetujui}
                            </span>
                        )}
                    </td>
                );
            case 'stok_final':
                return <td className="px-4 py-3">{stokBarangFinal}</td>;
            case 'satuan':
                return <td className="rounded-r-lg px-4 py-3">{item.barang?.satuan}</td>;
            default:
                return null;
        }
    };

    // Filter kolom tabel sesuai status permintaan
    const filteredTableColumns = getTableColumns(permintaanArr);

    const handlePrintApprovedForm = () => {
        if (!_isApproved) {
            return;
        }

        const encryptedId = encrypt(permintaanArr.id);
        const url = route('permintaan.print', { id: encryptedId, format: 'pdf' });
        window.open(url, '_blank');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Detail Permintaan - ${permintaanArr.nomor_surat}`} />
            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div className="flex items-center gap-3">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('permintaan.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Detail Form Permintaan</h1>
                            <p className="text-sm text-muted-foreground">Informasi status dan daftar barang permintaan</p>
                        </div>
                    </div>
                    {_isApproved && (
                        <Button className="cursor-pointer" type="button" onClick={handlePrintApprovedForm}>
                            <Printer className="mr-1 h-4 w-4" /> Cetak Form Permintaan
                        </Button>
                    )}
                </div>

                <Card className="border-border/70 bg-card/80">
                    <CardHeader>
                        <CardTitle>Informasi Permintaan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                            <div>
                                <p className="font-medium text-muted-foreground">Nomor Surat</p>
                                <p className="font-semibold">{permintaanArr.nomor_surat}</p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground">Status</p>
                                {permintaanArr.status == 'Approved' ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                        <Check className="h-3.5 w-3.5" /> Disetujui
                                    </span>
                                ) : permintaanArr.status == 'Submit' ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                        <Clock className="h-3.5 w-3.5" /> Menunggu Persetujuan
                                    </span>
                                ) : permintaanArr.status == 'Draft' ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                        <FileEdit className="h-3.5 w-3.5" /> Draft
                                    </span>
                                ) : permintaanArr.status == 'Ditolak' ? (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/30 dark:text-red-300">
                                        <MessageCircleX className="h-3.5 w-3.5" /> Ditolak
                                    </span>
                                ) : null}
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground">Dibuat Oleh</p>
                                <p className="font-semibold">{permintaanArr.user?.name}</p>
                            </div>
                            <div>
                                <p className="font-medium text-muted-foreground">Tanggal</p>
                                <p className="font-semibold">{formattedTanggal}</p>
                            </div>
                        </div>

                        {permintaanArr.status == 'Ditolak' && permintaanArr.alasan_tolak && (
                            <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                                <span className="mb-2 block flex items-center gap-1 text-sm font-semibold text-red-600 dark:text-red-400">
                                    <X className="h-4 w-4" />
                                    Alasan Penolakan
                                </span>
                                <p className="text-sm text-red-700 dark:text-red-300">{permintaanArr.alasan_tolak}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="border-border/70 bg-card/80">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5 text-primary" />
                            Daftar Barang yang Diminta
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSave();
                            }}
                        >
                            <div className="mb-6 overflow-x-auto rounded-xl border border-border/70 bg-card/70">
                                <table className="min-w-full">
                                    <thead>
                                        <tr className="border-b border-border/70 bg-muted/60 text-left text-foreground">
                                            {filteredTableColumns.map((col) => (
                                                <th key={col.key} className="px-4 py-3 text-left text-sm font-semibold">
                                                    {col.label}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {permintaanArr.items?.map((item: any, idx: number) => (
                                            <tr key={item.id_booking} className="border-b border-border/60 transition-colors hover:bg-muted/30">
                                                {filteredTableColumns.map((col) => renderCell(col, item, idx))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex justify-end gap-3">
                                <Button className="cursor-pointer" type="button" onClick={() => router.get('/permintaan')} variant="outline">
                                    ← Kembali
                                </Button>
                                {canEdit && (
                                    <Button className="cursor-pointer" type="submit">
                                        <Check className="mr-1 h-4 w-4" /> Simpan Penyesuaian
                                    </Button>
                                )}
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}

// Tambahkan fungsi handleEdit dan handleDelete sesuai kebutuhan
