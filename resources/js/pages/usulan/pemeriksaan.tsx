import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';

const breadcrumbs = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Pemeriksaan Usulan', href: '/usulan/pemeriksaan' },
];

const TABLE_COLUMNS = [
    { key: 'nama_barang', label: 'Nama Barang' },
    { key: 'merk', label: 'Merk' },
    { key: 'kategori', label: 'Kategori' },
    { key: 'satuan', label: 'Satuan' },
    { key: 'aksi', label: 'Aksi' },
];

interface UsulanPemeriksaanProps {
    usulan?: any;
}

export default function UsulanPemeriksaan({ usulan }: UsulanPemeriksaanProps) {
    const handleVerifikasi = (id: number) => {
        router.post(`/usulan/${id}/verifikasi`);
    };

    const handleTolak = (id: number) => {
        router.post(`/usulan/${id}/tolak`);
    };

    // Dinamis: render cell berdasarkan kolom
    const renderCell = (col: any, item: any) => {
        switch (col.key) {
            case 'nama_barang':
            case 'merk':
            case 'kategori':
            case 'satuan':
                return <td className="px-4 py-2">{item[col.key]}</td>;
            case 'aksi':
                return (
                    <td className="space-x-2 px-4 py-2">
                        <Button
                            size="sm"
                            className="cursor-pointer rounded bg-emerald-800 font-semibold text-white transition hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800"
                            onClick={() => handleVerifikasi(item.id)}
                        >
                            Verifikasi
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            className="cursor-pointer rounded border-red-400 font-semibold text-red-400 transition hover:bg-red-50 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900"
                            onClick={() => handleTolak(item.id)}
                        >
                            Tolak
                        </Button>
                    </td>
                );
            default:
                return null;
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pemeriksaan Usulan Barang" />
            <div className="mx-auto mt-8 max-w-5xl rounded-2xl border border-border/70 bg-card/80 p-6 shadow-lg">
                <h1 className="mb-6 text-center text-xl font-bold text-gray-900 dark:text-gray-100">Pemeriksaan Usulan Barang Persediaan</h1>
                <div className="overflow-x-auto">
                    <table className="min-w-full border-separate border-spacing-y-2 overflow-hidden rounded-xl">
                        <thead>
                            <tr className="bg-gradient-to-r from-blue-600 to-emerald-600 text-white">
                                {TABLE_COLUMNS.map((col, idx) => (
                                    <th
                                        key={col.key}
                                        className={`px-4 py-2 text-sm font-bold ${idx === 0 ? 'rounded-tl-xl' : ''} ${idx === TABLE_COLUMNS.length - 1 ? 'rounded-tr-xl' : ''}`}
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {usulan.length > 0 ? (
                                usulan.map((item: any) => (
                                    <tr key={item.id} className="rounded-xl border-b border-border/70 bg-card/70 text-foreground shadow-sm">
                                        {TABLE_COLUMNS.map((col) => renderCell(col, item))}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={TABLE_COLUMNS.length} className="px-4 py-6 text-center text-gray-400 dark:text-gray-500">
                                        Tidak ada usulan barang.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
