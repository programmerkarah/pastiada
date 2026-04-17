import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Link, router } from '@inertiajs/react';
import { AlertTriangle, FileDown, Filter, PackageX, Search } from 'lucide-react';
import { useState } from 'react';

interface LowStockItem {
    id_barang: number;
    kode_barang: string;
    nama_barang: string;
    merk: string;
    kategori: string;
    satuan: string;
    stok_tersedia: number;
    stok_barang: number;
    low_stock_threshold: number;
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

interface LowStockReportProps {
    items: Pagination;
    statistics: {
        habis: number;
        kritis: number;
        rendah: number;
    };
    filters: {
        search: string;
    };
}

export default function LowStockReport({ items, statistics, filters }: LowStockReportProps) {
    const breadcrumbs = [
        { title: 'Persediaan', href: '/stok-barang' },
        { title: 'Laporan Stok Rendah', href: '/persediaan/low-stock-report' },
    ];

    const [search, setSearch] = useState(filters.search);

    const handleSearch = () => {
        router.get('/persediaan/low-stock-report', { search }, { preserveState: true, preserveScroll: true });
    };

    const handleReset = () => {
        setSearch('');
        router.get('/persediaan/low-stock-report', {}, { preserveState: true });
    };

    const handleExport = () => {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        window.location.href = `/persediaan/low-stock-export?${params.toString()}`;
    };

    // Kategori: Habis (0), Kritis (0 < stock <= threshold), Rendah (threshold < stock < 2x threshold)
    const getStockStatus = (stock: number, threshold: number) => {
        if (stock === 0) {
            return {
                label: 'Habis',
                color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800',
            };
        } else if (stock > 0 && stock <= threshold) {
            return {
                label: 'Kritis',
                color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800',
            };
        } else if (stock > threshold && stock < threshold * 2) {
            return {
                label: 'Rendah',
                color: 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800',
            };
        }
        return {
            label: 'Aman',
            color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800',
        };
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-6">
                {/* Header */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 via-red-600 to-orange-700 p-8 text-white shadow-2xl dark:from-orange-900 dark:via-red-900 dark:to-orange-950">
                    <div className="absolute inset-0 opacity-10 dark:opacity-5">
                        <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-white blur-3xl"></div>
                    </div>
                    <div className="relative z-10">
                        <div className="flex items-start justify-between">
                            <div>
                                <h1 className="mb-2 flex items-center gap-3 text-4xl font-bold">
                                    <PackageX className="h-10 w-10" />
                                    Laporan Stok Rendah
                                </h1>
                                <p className="text-lg text-orange-100">
                                    Barang dengan status Habis, Kritis, atau Rendah berdasarkan threshold yang dikonfigurasi
                                </p>
                                <div className="mt-4 flex items-center gap-2 text-sm">
                                    <AlertTriangle className="h-5 w-5" />
                                    <Link href="/persediaan/low-stock-thresholds" className="font-medium underline hover:text-white">
                                        Atur Threshold Stok Rendah
                                    </Link>
                                </div>
                            </div>
                            <Button
                                onClick={handleExport}
                                variant="secondary"
                                className="bg-white/90 font-semibold text-orange-700 shadow-lg hover:bg-white"
                            >
                                <FileDown className="mr-2 h-5 w-5" />
                                Export Excel
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Filter Section */}
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-4 flex items-center gap-2">
                        <Filter className="h-5 w-5 text-gray-600 dark:text-gray-400" />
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
                        <Button onClick={handleSearch}>
                            <Search className="mr-2 h-4 w-4" />
                            Cari
                        </Button>
                        <Button onClick={handleReset} variant="outline">
                            Reset
                        </Button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                    <div className="rounded-xl border-2 border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 p-6 dark:border-gray-800 dark:from-gray-950/30 dark:to-gray-900/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Barang</p>
                                <p className="mt-1 text-3xl font-bold text-gray-700 dark:text-gray-300">{items.total}</p>
                            </div>
                            <PackageX className="h-12 w-12 text-gray-400 dark:text-gray-600" />
                        </div>
                    </div>
                    <div className="rounded-xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-red-100 p-6 dark:border-red-800 dark:from-red-950/30 dark:to-red-900/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-red-600 dark:text-red-400">Stok Habis</p>
                                <p className="mt-1 text-3xl font-bold text-red-700 dark:text-red-300">{statistics.habis}</p>
                            </div>
                            <PackageX className="h-12 w-12 text-red-400 dark:text-red-600" />
                        </div>
                    </div>
                    <div className="rounded-xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100 p-6 dark:border-orange-800 dark:from-orange-950/30 dark:to-orange-900/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-orange-600 dark:text-orange-400">Stok Kritis</p>
                                <p className="mt-1 text-3xl font-bold text-orange-700 dark:text-orange-300">{statistics.kritis}</p>
                            </div>
                            <PackageX className="h-12 w-12 text-orange-400 dark:text-orange-600" />
                        </div>
                    </div>
                    <div className="rounded-xl border-2 border-yellow-200 bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 dark:border-yellow-800 dark:from-yellow-950/30 dark:to-yellow-900/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Stok Rendah</p>
                                <p className="mt-1 text-3xl font-bold text-yellow-700 dark:text-yellow-300">{statistics.rendah}</p>
                            </div>
                            <PackageX className="h-12 w-12 text-yellow-400 dark:text-yellow-600" />
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="border-b border-gray-200 bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800">
                                <tr>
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
                                        Threshold
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Stok Tersedia
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold tracking-wider text-gray-700 uppercase dark:text-gray-300">
                                        Status
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-zinc-800">
                                {items.data.length > 0 ? (
                                    items.data.map((item) => {
                                        const status = getStockStatus(item.stok_tersedia, item.low_stock_threshold);

                                        return (
                                            <tr key={item.id_barang} className="transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800/50">
                                                <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{item.nama_barang}</td>
                                                <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">{item.merk}</td>
                                                <td className="px-6 py-4 text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">
                                                    {item.kategori}
                                                </td>
                                                <td className="px-6 py-4 text-center text-sm whitespace-nowrap text-gray-600 dark:text-gray-400">
                                                    {item.low_stock_threshold}
                                                </td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                                        {item.stok_tersedia} {item.satuan}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${status.color}`}
                                                    >
                                                        {status.label}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center">
                                            <PackageX className="mx-auto mb-4 h-16 w-16 text-gray-400 dark:text-gray-600" />
                                            <p className="text-lg font-medium text-gray-500 dark:text-gray-400">
                                                Tidak ada barang dengan stok rendah
                                            </p>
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
                                        className="min-w-[40px]"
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
        </AppLayout>
    );
}
