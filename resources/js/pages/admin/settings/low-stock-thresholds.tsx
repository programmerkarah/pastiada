import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Link, router, useForm } from '@inertiajs/react';
import { FileDown, Save, Search, Settings, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface LowStockItem {
    id_barang: number;
    kode_barang: string;
    nama_barang: string;
    merk: string;
    kategori: string;
    satuan: string;
    stok_tersedia: number;
    stok_barang: number;
    low_stock_threshold: number | null;
    foto_barang?: string;
}

interface Pagination {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
    data: LowStockItem[];
}

interface LowStockThresholdsProps {
    items: Pagination;
    filters: {
        search: string;
    };
}

export default function LowStockThresholds({ items, filters }: LowStockThresholdsProps) {
    const breadcrumbs = [
        { title: 'Persediaan', href: '/stok-barang' },
        { title: 'Atur Threshold Stok Rendah', href: '/persediaan/low-stock-thresholds' },
    ];

    const [search, setSearch] = useState(filters.search);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editValue, setEditValue] = useState<number>(0);
    const [showImportModal, setShowImportModal] = useState(false);

    const { data, setData, post, processing } = useForm({
        file: null as File | null,
    });

    const handleSearch = () => {
        router.get('/persediaan/low-stock-thresholds', { search }, { preserveState: true, preserveScroll: true });
    };

    const handleReset = () => {
        setSearch('');
        router.get('/persediaan/low-stock-thresholds', {}, { preserveState: true });
    };

    const handleExportTemplate = () => {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        window.location.href = `/persediaan/low-stock-template?${params.toString()}`;
    };

    const startEdit = (item: LowStockItem) => {
        setEditingId(item.id_barang);
        setEditValue(item.low_stock_threshold || 10);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditValue(0);
    };

    const saveThreshold = (id: number) => {
        router.post(
            `/persediaan/low-stock-threshold/${id}`,
            { low_stock_threshold: editValue },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    toast.success('Threshold berhasil diperbarui');
                    setEditingId(null);
                },
                onError: () => {
                    toast.error('Gagal memperbarui threshold');
                },
            },
        );
    };

    const handleImport = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.file) {
            toast.error('Silakan pilih file Excel terlebih dahulu');
            return;
        }

        post('/persediaan/import-low-stock-thresholds', {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                toast.success('Berhasil mengimpor threshold');
                setShowImportModal(false);
                setData('file', null);
            },
            onError: (errors) => {
                toast.error('Gagal mengimpor file');
                console.error(errors);
            },
        });
    };

    const getStockStatus = (stok: number, threshold: number | null) => {
        const effectiveThreshold = threshold || 10;
        if (stok <= effectiveThreshold) {
            return {
                color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30',
                label: 'Rendah',
            };
        }
        return {
            color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30',
            label: 'Aman',
        };
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                <PageHeader
                    icon={Settings}
                    title="Pengaturan Threshold Stok Rendah"
                    description="Kelola batas minimum stok untuk setiap barang"
                    actions={
                        <div className="flex gap-3">
                            <Button onClick={handleExportTemplate} variant="outline" className="cursor-pointer">
                                <FileDown className="mr-2 h-5 w-5" />
                                Download Template
                            </Button>
                            <Button onClick={() => setShowImportModal(true)} variant="outline" className="cursor-pointer">
                                <Upload className="mr-2 h-5 w-5" />
                                Import Excel
                            </Button>
                        </div>
                    }
                />

                {/* Search Bar */}
                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                    <div className="mb-4 flex items-center gap-2">
                        <Search className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Cari Barang</h3>
                    </div>
                    <div className="flex gap-4">
                        <Input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Nama, merk, kategori, kode barang..."
                            className="flex-1"
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                        <Button className="cursor-pointer" onClick={handleSearch}>
                            <Search className="mr-2 h-4 w-4" />
                            Cari
                        </Button>
                        <Button className="cursor-pointer" onClick={handleReset} variant="outline">
                            Reset
                        </Button>
                    </div>
                </div>

                {/* Items Table */}
                <div className="glass-card bubble-shadow overflow-hidden rounded-xl border border-white/30 dark:border-white/10">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="glass-strong border-b border-white/20 dark:border-white/10">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Kode Barang
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Nama Barang
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Merk
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Kategori
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Stok Tersedia
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Threshold
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Status
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10 dark:divide-white/5">
                                {items.data.length > 0 ? (
                                    items.data.map((item) => {
                                        const isEditing = editingId === item.id_barang;
                                        const status = getStockStatus(item.stok_tersedia, item.low_stock_threshold);

                                        return (
                                            <tr key={item.id_barang} className="transition-colors hover:bg-white/10 dark:hover:bg-white/5">
                                                <td className="px-6 py-4 text-sm font-medium whitespace-nowrap text-gray-900 dark:text-gray-100">
                                                    {item.kode_barang}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{item.nama_barang}</td>
                                                <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">{item.merk}</td>
                                                <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">
                                                    {item.kategori}
                                                </td>
                                                <td className="px-6 py-4 text-center text-sm font-medium whitespace-nowrap text-gray-900 dark:text-gray-100">
                                                    {item.stok_tersedia} {item.satuan}
                                                </td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    {isEditing ? (
                                                        <Input
                                                            type="number"
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(Number(e.target.value))}
                                                            min="0"
                                                            className="mx-auto w-24 text-center"
                                                            autoFocus
                                                        />
                                                    ) : (
                                                        <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-900 dark:bg-gray-800 dark:text-gray-100">
                                                            {item.low_stock_threshold ?? 10}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${status.color}`}
                                                    >
                                                        {status.label}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    {isEditing ? (
                                                        <div className="flex items-center justify-center gap-2">
                                                            <Button
                                                                className="h-8 cursor-pointer"
                                                                size="sm"
                                                                onClick={() => saveThreshold(item.id_barang)}
                                                            >
                                                                <Save className="h-4 w-4" />
                                                            </Button>
                                                            <Button size="sm" variant="outline" onClick={cancelEdit} className="h-8 cursor-pointer">
                                                                <X className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        <Button
                                                            className="cursor-pointer"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => startEdit(item)}
                                                        >
                                                            Atur
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="px-6 py-12 text-center">
                                            <Settings className="mx-auto mb-4 h-16 w-16 text-gray-400 dark:text-gray-600" />
                                            <p className="text-lg font-medium text-gray-500 dark:text-gray-400">Tidak ada data barang</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {items.data.length > 0 && (
                        <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-zinc-700 dark:bg-zinc-800">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                Menampilkan{' '}
                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                    {(items.current_page - 1) * items.per_page + 1}
                                </span>{' '}
                                -{' '}
                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                    {Math.min(items.current_page * items.per_page, items.total)}
                                </span>{' '}
                                dari <span className="font-semibold text-gray-900 dark:text-gray-100">{items.total}</span> data
                            </div>
                            <div className="flex gap-2">
                                {items.links.map((link, index) => (
                                    <Button
                                        key={index}
                                        onClick={() => link.url && router.visit(link.url)}
                                        disabled={!link.url || link.active}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        className="min-w-[40px] cursor-pointer"
                                    >
                                        <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                    </Button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Back Button */}
                <div className="flex justify-start">
                    <Link href="/dashboard">
                        <Button variant="outline">
                            <span>← Kembali ke Dashboard</span>
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Import Modal */}
            {showImportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="mx-4 w-full max-w-md rounded-xl bg-white p-8 shadow-2xl dark:bg-zinc-900">
                        <div className="mb-6 flex items-center justify-between">
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Import Threshold dari Excel</h2>
                            <button
                                onClick={() => setShowImportModal(false)}
                                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                            >
                                <X className="h-6 w-6" />
                            </button>
                        </div>

                        <form onSubmit={handleImport} className="space-y-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Pilih File Excel</label>
                                <Input
                                    type="file"
                                    accept=".xlsx,.xls"
                                    onChange={(e) => setData('file', e.target.files?.[0] || null)}
                                    className="w-full"
                                />
                                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                                    Download template terlebih dahulu, kemudian isi kolom "Threshold Stok Rendah"
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <Button type="submit" disabled={processing} className="flex-1">
                                    <Upload className="mr-2 h-4 w-4" />
                                    {processing ? 'Mengimpor...' : 'Import'}
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setShowImportModal(false)} className="flex-1">
                                    Batal
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
