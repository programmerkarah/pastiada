import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { CheckCircle, FileText, LibraryBig } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Rekap Usulan', href: '/usulan/rekap' },
];

const TABLE_COLUMNS = [
    { key: 'user', label: 'Nama User' },
    { key: 'total_usulan', label: 'Jumlah Usulan' },
    { key: 'total_jumlah', label: 'Total Barang Diusulkan' },
    { key: 'aksi', label: 'Aksi' },
];

interface UsulanRekapProps {
    rekap?: any;
}

export default function UsulanRekap({ rekap }: UsulanRekapProps) {
    const rekapData = JSON.parse(atob(rekap));

    const [openDialog, setOpenDialog] = useState(false);
    const [detailUser, setDetailUser] = useState<any>(null);
    const [detailUsulan, setDetailUsulan] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Ambil role aktif dari window atau props (disesuaikan dengan implementasi Anda)
    const activeRole = rekapData[0]?.user?.role;

    // Pastikan detailUsulan selalu array
    const safeDetailUsulan = Array.isArray(detailUsulan) ? detailUsulan : [];

    // Menggunakan GET request ke route usulan.detail
    const handleDetail = (item: any) => {
        setLoading(true);
        setDetailUser(item.user);
        router.get(
            route('usulan.detail', item.user_id),
            {},
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    setDetailUsulan(Array.isArray(page.props.usulan) ? page.props.usulan : []);
                    setOpenDialog(true);
                    setLoading(false);
                },
                onError: () => {
                    setDetailUsulan([]);
                    setOpenDialog(true);
                    setLoading(false);
                },
            },
        );
    };

    const handleCreateUsulan = () => {
        router.get('/usulan/create');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Rekap Usulan Barang" />
            <div className="mt-8 rounded-xl border border-border/70 bg-card/80 p-6 shadow">
                <div className="mb-6 flex items-center justify-between">
                    <h1 className="text-center text-xl font-bold text-gray-900 dark:text-gray-100">Rekap Usulan Barang Persediaan</h1>
                    {activeRole === 'User' && (
                        <Button
                            className="cursor-pointer rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white shadow transition hover:bg-emerald-800 dark:bg-emerald-800 dark:hover:bg-emerald-900"
                            onClick={handleCreateUsulan}
                        >
                            + Usulan Baru
                        </Button>
                    )}
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-emerald-800 text-white dark:bg-emerald-700">
                                {TABLE_COLUMNS.map((col, idx) => (
                                    <th
                                        key={col.key}
                                        className={`px-3 py-2 font-semibold ${idx === 0 ? 'rounded-tl-lg' : ''} ${idx === TABLE_COLUMNS.length - 1 ? 'rounded-tr-lg' : ''}`}
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rekapData.length > 0 ? (
                                rekapData.map((item: any) => (
                                    <tr key={item.user_id} className="border-b border-border/70 bg-card/60 text-foreground">
                                        <td className="px-3 py-2">{item.user?.name ?? '-'}</td>
                                        <td className="px-3 py-2 text-center">{item.total_usulan}</td>
                                        <td className="px-3 py-2 text-center">{item.total_jumlah}</td>
                                        <td className="px-3 py-2 text-center">
                                            <Button
                                                className="cursor-pointer rounded bg-emerald-600 px-3 py-1 text-white transition hover:bg-emerald-700 dark:bg-emerald-800 dark:hover:bg-emerald-900"
                                                onClick={() => handleDetail(item)}
                                                disabled={loading}
                                            >
                                                {loading ? 'Memuat...' : 'Detail'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={TABLE_COLUMNS.length} className="px-3 py-6 text-center text-gray-400 dark:text-gray-500">
                                        Tidak ada data rekap usulan.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border border-border/80 bg-card/95 shadow-2xl backdrop-blur-xl">
                    <DialogHeader className="border-b border-border/70 pb-4">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            <LibraryBig /> Detail Usulan - {detailUser?.name}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="mt-4 overflow-x-auto pt-2">
                        {safeDetailUsulan.length > 0 ? (
                            <table className="mb-2 min-w-full overflow-hidden rounded-2xl border-2 border-border/70 text-sm">
                                <thead>
                                    <tr className="bg-gradient-to-r from-blue-600 to-emerald-600 text-white">
                                        <th className="px-4 py-3 text-left font-bold">Nama Barang</th>
                                        <th className="px-4 py-3 text-left font-bold">Merk</th>
                                        <th className="px-4 py-3 text-left font-bold">Kategori</th>
                                        <th className="px-4 py-3 text-left font-bold">Satuan</th>
                                        <th className="px-4 py-3 text-center font-bold">Jumlah</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {safeDetailUsulan.map((u, idx) => (
                                        <tr
                                            key={idx}
                                            className="border-b border-border/70 bg-card/70 text-foreground transition-colors hover:bg-muted/30"
                                        >
                                            <td className="px-4 py-3 font-medium">{u.nama_barang}</td>
                                            <td className="px-4 py-3">{u.merk}</td>
                                            <td className="px-4 py-3">{u.kategori}</td>
                                            <td className="px-4 py-3">{u.satuan}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="inline-flex items-center rounded-lg bg-emerald-100 px-3 py-1 font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                                    {u.jumlah}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="py-12 text-center text-gray-500 italic dark:text-gray-400">
                                <FileText className="mr-2 inline h-5 w-5 text-gray-400" />
                                Tidak ada detail usulan barang.
                            </div>
                        )}
                    </div>
                    <div className="flex justify-end border-t border-border/70 pt-4">
                        <Button
                            className="cursor-pointer rounded-xl bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:from-gray-700 hover:to-gray-800 hover:shadow-lg"
                            onClick={() => setOpenDialog(false)}
                        >
                            <CheckCircle className="mr-1 h-4 w-4" /> Tutup
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
