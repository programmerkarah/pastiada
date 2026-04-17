import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, CalendarRange, Download, FileBarChart2, Package, Search } from 'lucide-react';
import { useState } from 'react';

type ReportRow = {
    id_barang: number;
    nama_barang: string;
    merk: string;
    kategori: string;
    stok_awal_bulan: number;
    jumlah_masuk: number;
    jumlah_keluar: number;
    stok_akhir: number;
};

type MonthOption = {
    value: string;
    label: string;
};

export default function MonthlyStockReport({
    rows,
    pagination,
    summary,
    selectedMonth,
    monthOptions,
    filters,
}: {
    rows: ReportRow[];
    pagination: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    summary: {
        total_barang: number;
        total_stok_awal: number;
        total_masuk: number;
        total_keluar: number;
        total_stok_akhir: number;
        jumlah_jenis_barang_masuk: number;
        jumlah_jenis_barang_keluar: number;
    };
    selectedMonth: string;
    monthOptions: MonthOption[];
    filters: {
        search: string;
        per_page: number;
        sort_by: string;
        sort_dir: string;
    };
}) {
    const [bulan, setBulan] = useState(selectedMonth);
    const [search, setSearch] = useState(filters.search ?? '');
    const [perPage, setPerPage] = useState<number>(filters.per_page ?? 10);
    const [sortBy, setSortBy] = useState<string>(filters.sort_by ?? 'nama_barang');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>(filters.sort_dir === 'desc' ? 'desc' : 'asc');

    const breadcrumbs = [
        { title: 'Laporan', href: '#' },
        { title: 'Laporan Stok Bulanan', href: '/persediaan/monthly-stock-report' },
    ];

    const handleShowReport = (): void => {
        router.get(
            route('persediaan.monthly-stock-report'),
            { bulan, search, per_page: perPage, sort_by: sortBy, sort_dir: sortDir },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleSort = (column: string): void => {
        const nextSortDir: 'asc' | 'desc' = sortBy === column && sortDir === 'asc' ? 'desc' : 'asc';
        setSortBy(column);
        setSortDir(nextSortDir);

        router.get(
            route('persediaan.monthly-stock-report'),
            { bulan, search, per_page: perPage, sort_by: column, sort_dir: nextSortDir },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handlePage = (url: string | null): void => {
        if (!url) {
            return;
        }

        router.visit(url, { preserveState: true, preserveScroll: true });
    };

    const handleExport = (): void => {
        const query = new URLSearchParams({ bulan, search, sort_by: sortBy, sort_dir: sortDir }).toString();
        window.location.href = `${route('persediaan.monthly-stock-export')}?${query}`;
    };

    const sortIcon = (column: string) => {
        if (sortBy !== column) {
            return null;
        }

        return sortDir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />;
    };

    const SortableHeader = ({ column, label, align = 'left' }: { column: string; label: string; align?: 'left' | 'right' }) => (
        <th
            className={`px-4 py-3 text-xs font-semibold tracking-wide text-gray-700 uppercase dark:text-zinc-300 ${align === 'right' ? 'text-right' : 'text-left'}`}
        >
            <button
                type="button"
                onClick={() => handleSort(column)}
                className={`inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-300 ${align === 'right' ? 'ml-auto' : ''}`}
            >
                <span>{label}</span>
                {sortIcon(column)}
            </button>
        </th>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-6 p-4">
                <PageHeader
                    icon={FileBarChart2}
                    title="Laporan Stok Bulanan"
                    description="Menampilkan kondisi stok awal bulan, jumlah keluar, dan stok akhir untuk bulan terpilih."
                />

                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-4 dark:border-white/10">
                    <div className="grid gap-3 md:grid-cols-4">
                        <div className="w-full">
                            <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-300">Pilih Bulan</label>
                            <Select value={bulan} onValueChange={setBulan}>
                                <SelectTrigger className="glass w-full border border-white/30 dark:border-white/10">
                                    <CalendarRange className="h-4 w-4 text-gray-500" />
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {monthOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="w-full">
                            <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-300">Cari Barang</label>
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500" />
                                <Input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    onKeyDown={(event) => event.key === 'Enter' && handleShowReport()}
                                    placeholder="Nama, merk, kategori..."
                                    className="pl-10"
                                />
                            </div>
                        </div>

                        <div className="w-full">
                            <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-300">Baris per Halaman</label>
                            <Select value={String(perPage)} onValueChange={(v) => setPerPage(Number(v))}>
                                <SelectTrigger className="glass w-full border border-white/30 dark:border-white/10">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[10, 20, 50, 100].map((value) => (
                                        <SelectItem key={value} value={String(value)}>
                                            {value}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-end gap-2">
                            <Button onClick={handleShowReport} className="cursor-pointer">
                                Tampilkan
                            </Button>
                            <Button onClick={handleExport} variant="outline" className="cursor-pointer">
                                <Download className="mr-2 h-4 w-4" /> Export Excel
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-4 dark:border-white/10">
                        <p className="text-sm text-gray-500 dark:text-zinc-400">Total Barang</p>
                        <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-zinc-100">{summary.total_barang}</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-blue-300/30 p-4 dark:border-blue-500/20">
                        <p className="text-sm text-blue-700 dark:text-blue-300">Total Stok Awal</p>
                        <p className="mt-1 text-2xl font-bold text-blue-800 dark:text-blue-200">{summary.total_stok_awal}</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-indigo-300/30 p-4 dark:border-indigo-500/20">
                        <p className="text-sm text-indigo-700 dark:text-indigo-300">Total Masuk</p>
                        <p className="mt-1 text-2xl font-bold text-indigo-800 dark:text-indigo-200">{summary.total_masuk}</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-orange-300/30 p-4 dark:border-orange-500/20">
                        <p className="text-sm text-orange-700 dark:text-orange-300">Total Keluar</p>
                        <p className="mt-1 text-2xl font-bold text-orange-800 dark:text-orange-200">{summary.total_keluar}</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-emerald-300/30 p-4 dark:border-emerald-500/20">
                        <p className="text-sm text-emerald-700 dark:text-emerald-300">Total Stok Akhir</p>
                        <p className="mt-1 text-2xl font-bold text-emerald-800 dark:text-emerald-200">{summary.total_stok_akhir}</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-cyan-300/30 p-4 dark:border-cyan-500/20">
                        <p className="text-sm text-cyan-700 dark:text-cyan-300">Jumlah Barang Masuk</p>
                        <p className="mt-1 text-2xl font-bold text-cyan-800 dark:text-cyan-200">{summary.jumlah_jenis_barang_masuk}</p>
                        <p className="mt-0.5 text-xs text-cyan-600 dark:text-cyan-400">jenis barang dengan transaksi masuk</p>
                    </div>
                    <div className="glass-card bubble-shadow rounded-xl border border-rose-300/30 p-4 dark:border-rose-500/20">
                        <p className="text-sm text-rose-700 dark:text-rose-300">Jumlah Barang Keluar</p>
                        <p className="mt-1 text-2xl font-bold text-rose-800 dark:text-rose-200">{summary.jumlah_jenis_barang_keluar}</p>
                        <p className="mt-0.5 text-xs text-rose-600 dark:text-rose-400">jenis barang dengan transaksi keluar</p>
                    </div>
                </div>

                <div className="glass-card bubble-shadow overflow-hidden rounded-xl border border-white/30 dark:border-white/10">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[900px]">
                            <thead className="glass-strong">
                                <tr className="border-b border-white/20 dark:border-white/10">
                                    <SortableHeader column="nama_barang" label="Nama Barang" />
                                    <SortableHeader column="merk" label="Merk Barang" />
                                    <SortableHeader column="kategori" label="Kategori" />
                                    <SortableHeader column="stok_awal_bulan" label="Stok Awal Bulan" align="right" />
                                    <SortableHeader column="jumlah_masuk" label="Jumlah Masuk" align="right" />
                                    <SortableHeader column="jumlah_keluar" label="Jumlah Keluar" align="right" />
                                    <SortableHeader column="stok_akhir" label="Stok Akhir" align="right" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10 dark:divide-white/5">
                                {rows.length > 0 ? (
                                    rows.map((item) => (
                                        <tr key={item.id_barang} className="transition-colors hover:bg-white/10 dark:hover:bg-white/5">
                                            <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-zinc-100">{item.nama_barang}</td>
                                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-zinc-300">{item.merk}</td>
                                            <td className="px-4 py-3 text-sm text-gray-700 dark:text-zinc-300">{item.kategori}</td>
                                            <td className="px-4 py-3 text-right text-sm text-gray-700 dark:text-zinc-300">{item.stok_awal_bulan}</td>
                                            <td className="px-4 py-3 text-right text-sm text-indigo-700 dark:text-indigo-300">{item.jumlah_masuk}</td>
                                            <td className="px-4 py-3 text-right text-sm text-orange-700 dark:text-orange-300">
                                                {item.jumlah_keluar}
                                            </td>
                                            <td className="px-4 py-3 text-right text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                                                {item.stok_akhir}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-10 text-center text-gray-500 dark:text-zinc-400">
                                            <div className="flex flex-col items-center gap-2">
                                                <Package className="h-8 w-8" />
                                                Tidak ada data stok untuk bulan ini.
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {pagination.total > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 dark:border-zinc-700">
                            <p className="text-sm text-gray-600 dark:text-zinc-400">
                                Menampilkan {(pagination.current_page - 1) * pagination.per_page + 1} -{' '}
                                {Math.min(pagination.current_page * pagination.per_page, pagination.total)} dari {pagination.total} data
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {pagination.links.map((link, index) => (
                                    <Button
                                        key={index}
                                        size="sm"
                                        variant={link.active ? 'default' : 'outline'}
                                        disabled={!link.url}
                                        onClick={() => handlePage(link.url)}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className="cursor-pointer"
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
