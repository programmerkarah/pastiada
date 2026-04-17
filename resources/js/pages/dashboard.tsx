import PermintaanLineGraph from '@/components/PermintaanLineGraph';
import DatePicker from '@/components/ui/date-picker';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    BarChart3,
    CalendarDays,
    Check,
    CheckCircle,
    Clock,
    DollarSign,
    FileEdit,
    FileSpreadsheet,
    FileText,
    Handshake,
    PackageOpen,
    PackagePlus,
    PackageSearch,
    ShoppingCart,
    TrendingUp,
    Truck,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

export default function Dashboard() {
    const {
        auth,
        error,
        success,
        appName,
        totalBarang,
        totalPermintaan,
        totalUsulan,
        permintaanDraft,
        permintaanPending,
        permintaanApproved,
        permintaanRejected,
        barangStokRendah,
        aktivitas,
        statPermintaan,
        permintaanTerbaru,
        isActiveAdmin,
        canAccessLowStock,
        totalUsulanPengadaan,
        totalPerencanaanPengadaan,
        totalPelaksanaanPengadaan,
        pelaksanaanVerifikasiDokumen,
        pelaksanaanSerahTerima,
        pelaksanaanSelesai,
        totalTransferStok,
        transferPending,
        transferSelesai,
        transferDitolak,
        totalCalonPenyedia,
        totalPenawaran,
        totalNilaiKontrak,
        transferTerbaru,
        topBarangBaru,
        topBarangSeringDiminta,
    } = usePage().props as {
        auth?: { user: { role: string } };
        error?: string;
        success?: string;
        appName?: string;
        totalBarang?: number;
        totalPermintaan?: number;
        totalUsulan?: number;
        permintaanDraft?: number;
        permintaanPending?: number;
        permintaanApproved?: number;
        permintaanRejected?: number;
        barangStokRendah?: Array<{ id_barang: number; nama_barang: string; merk: string; stok_tersedia: number; satuan: string }>;
        aktivitas?: Array<{ waktu: string; aksi: string; type: string; keterangan: string; status: string }>;
        statPermintaan?: Array<any>;
        permintaanTerbaru?: Array<{ id: number; nomor_surat: string; tanggal: string; status: string; jumlah_item: number; tim: string }>;
        isActiveAdmin?: boolean;
        canAccessLowStock?: boolean;
        totalUsulanPengadaan?: number;
        totalPerencanaanPengadaan?: number;
        totalPelaksanaanPengadaan?: number;
        pelaksanaanVerifikasiDokumen?: number;
        pelaksanaanSerahTerima?: number;
        pelaksanaanSelesai?: number;
        totalTransferStok?: number;
        transferPending?: number;
        transferSelesai?: number;
        transferDitolak?: number;
        totalCalonPenyedia?: number;
        totalPenawaran?: number;
        totalNilaiKontrak?: number;
        transferTerbaru?: Array<{ id: number; tanggal: string; status: string; jumlah_item: number; keterangan: string }>;
        topBarangBaru?: Array<{ id_barang: number; nama_barang: string; merk: string; satuan: string; tanggal_ditambahkan: string }>;
        topBarangSeringDiminta?: Array<{
            id_barang: number;
            nama_barang: string;
        }>;
    };

    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const statPermintaanSafe = useMemo(() => {
        if (!Array.isArray(statPermintaan)) {
            return [];
        }

        return [...statPermintaan].filter((item) => item?.tanggal).sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
    }, [statPermintaan]);

    const minAvailableDate = statPermintaanSafe[0]?.tanggal ?? '';
    const maxAvailableDate = statPermintaanSafe[statPermintaanSafe.length - 1]?.tanggal ?? '';

    useEffect(() => {
        if (!minAvailableDate || !maxAvailableDate) {
            return;
        }

        setStartDate((prev) => prev || minAvailableDate);
        setEndDate((prev) => prev || maxAvailableDate);
    }, [maxAvailableDate, minAvailableDate]);

    const filteredStatPermintaan = useMemo(() => {
        if (!startDate || !endDate) {
            return statPermintaanSafe;
        }

        const normalizedStart = startDate <= endDate ? startDate : endDate;
        const normalizedEnd = endDate >= startDate ? endDate : startDate;

        return statPermintaanSafe.filter((item) => item.tanggal >= normalizedStart && item.tanggal <= normalizedEnd);
    }, [endDate, startDate, statPermintaanSafe]);

    const applyQuickRange = (days: number) => {
        if (!maxAvailableDate) {
            return;
        }

        const end = new Date(maxAvailableDate);
        const start = new Date(end);
        start.setDate(end.getDate() - Math.max(0, days - 1));

        const formatAsIsoDate = (date: Date) => date.toISOString().split('T')[0];

        setStartDate(formatAsIsoDate(start));
        setEndDate(formatAsIsoDate(end));
    };

    useEffect(() => {
        if (error) {
            toast.error(error, { duration: 1200 });
        } else if (success) {
            toast.success(success, { duration: 1200 });
        }
    }, [error, success]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <div className="space-y-6">
                {/* Header Section */}
                <div className="glass-card bubble-shadow animate-float-delayed group relative overflow-hidden rounded-3xl border border-white/30 p-8 dark:border-white/10">
                    <div className="bg-grid-slate-100 dark:bg-grid-slate-700/25 absolute inset-0 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.5))] opacity-30"></div>
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-500/5 to-pink-500/5 opacity-0 transition-opacity duration-700 group-hover:opacity-100"></div>
                    <div className="relative z-10">
                        <h1 className="animate-gradient mb-3 bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-[length:200%_auto] bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl dark:from-blue-400 dark:via-emerald-400 dark:to-blue-400">
                            Dashboard {appName || 'Manajemen Persediaan'}
                        </h1>
                        <p className="mb-2 text-lg font-semibold text-gray-700 dark:text-gray-200">
                            Pengelolaan Administrasi Barang Persediaan dan Distribusi Aset
                        </p>
                        <p className="max-w-3xl text-sm text-gray-600 dark:text-gray-400">
                            Selamat datang! Kelola stok dan administrasi barang persediaan Anda secara efisien dalam satu sistem terintegrasi
                        </p>
                    </div>
                </div>

                <div className="grid auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
                    {/* Card Statistik Barang */}
                    <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-blue-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-blue-500/20">
                        <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-blue-600/20 dark:to-indigo-600/20"></div>
                        <div className="relative z-10 flex flex-col items-center p-6 text-center">
                            <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-blue-600 dark:to-blue-700">
                                <PackageOpen className="h-8 w-8 text-white" />
                            </div>
                            <div className="mb-2 text-base font-semibold text-blue-900 md:text-lg dark:text-blue-200">Total Barang</div>
                            <div className="mb-1 text-4xl font-extrabold text-blue-600 md:text-5xl dark:text-blue-400">{totalBarang ?? 0}</div>
                            <div className="text-xs tracking-wide text-blue-700 uppercase dark:text-blue-300">Barang Tersedia</div>
                        </div>
                    </div>

                    {/* Card Permintaan Barang */}
                    <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-emerald-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-emerald-500/20">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/20 to-teal-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-emerald-600/20 dark:to-teal-600/20"></div>
                        <div className="relative z-10 flex flex-col items-center p-6 text-center">
                            <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-emerald-600 dark:to-emerald-700">
                                <PackageSearch className="h-8 w-8 text-white" />
                            </div>
                            <div className="mb-2 text-base font-semibold text-emerald-900 md:text-lg dark:text-emerald-200">Permintaan Barang</div>
                            <div className="mb-1 text-4xl font-extrabold text-emerald-600 md:text-5xl dark:text-emerald-400">
                                {totalPermintaan ?? 0}
                            </div>
                            <div className="text-xs tracking-wide text-emerald-700 uppercase dark:text-emerald-300">Total Form Permintaan</div>
                        </div>
                    </div>

                    {/* Card Usulan Barang */}
                    <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-orange-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-orange-500/20">
                        <div className="absolute inset-0 bg-gradient-to-br from-orange-400/20 to-red-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-orange-600/20 dark:to-red-600/20"></div>
                        <div className="relative z-10 flex flex-col items-center p-6 text-center">
                            <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-orange-600 dark:to-orange-700">
                                <PackagePlus className="h-8 w-8 text-white" />
                            </div>
                            <div className="mb-2 text-base font-semibold text-orange-900 md:text-lg dark:text-orange-200">Usulan Barang</div>
                            <div className="mb-1 text-4xl font-extrabold text-orange-600 md:text-5xl dark:text-orange-400">{totalUsulan ?? 0}</div>
                            <div className="text-xs tracking-wide text-orange-700 uppercase dark:text-orange-300">Pengajuan Baru</div>
                        </div>
                    </div>
                </div>

                {/* Status Permintaan Breakdown */}
                <div className="grid auto-rows-min grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
                    <div className="glass-card bubble-shadow group rounded-2xl border border-white/20 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-xs tracking-wide text-gray-600 uppercase dark:text-gray-400">Draft</p>
                                <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">{permintaanDraft ?? 0}</p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-700">
                                <FileEdit className="h-8 w-8 text-gray-400" />
                            </div>
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow group rounded-2xl border border-blue-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-blue-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-xs tracking-wide text-blue-700 uppercase dark:text-blue-300">Pending</p>
                                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{permintaanPending ?? 0}</p>
                            </div>
                            <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-blue-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-blue-600 dark:to-blue-700">
                                <Clock className="h-8 w-8 text-amber-400" />
                            </div>
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow group rounded-2xl border border-green-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-green-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-xs tracking-wide text-green-700 uppercase dark:text-green-300">Disetujui</p>
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{permintaanApproved ?? 0}</p>
                            </div>
                            <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-green-400 to-green-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-green-600 dark:to-green-700">
                                <CheckCircle className="h-8 w-8 text-emerald-900 dark:text-emerald-400" />
                            </div>
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow group rounded-2xl border border-red-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-red-500/20">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-xs tracking-wide text-red-700 uppercase dark:text-red-300">Ditolak</p>
                                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{permintaanRejected ?? 0}</p>
                            </div>
                            <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-red-400 to-red-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-red-600 dark:to-red-700">
                                <X className="h-8 w-8 text-red-900 dark:text-red-400" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Procurement Pipeline Section */}
                <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-6 backdrop-blur-xl dark:border-white/10">
                    <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                        <ShoppingCart className="h-6 w-6 text-purple-600" />
                        Pipeline Pengadaan Barang
                    </h2>
                    <div className="grid auto-rows-min grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
                        {/* Usulan Pengadaan */}
                        <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-purple-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-purple-500/20">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-400/20 to-pink-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-purple-600/20 dark:to-pink-600/20"></div>
                            <div className="relative z-10 flex flex-col items-center p-6 text-center">
                                <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-purple-600 dark:to-purple-700">
                                    <FileEdit className="h-8 w-8 text-white" />
                                </div>
                                <div className="mb-2 text-base font-semibold text-purple-900 md:text-lg dark:text-purple-200">Usulan Pengadaan</div>
                                <div className="mb-1 text-4xl font-extrabold text-purple-600 md:text-5xl dark:text-purple-400">
                                    {totalUsulanPengadaan ?? 0}
                                </div>
                                <div className="text-xs tracking-wide text-purple-700 uppercase dark:text-purple-300">Total Usulan</div>
                            </div>
                        </div>

                        {/* Perencanaan Pengadaan */}
                        <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-indigo-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-indigo-500/20">
                            <div className="absolute inset-0 bg-gradient-to-br from-indigo-400/20 to-blue-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-indigo-600/20 dark:to-blue-600/20"></div>
                            <div className="relative z-10 flex flex-col items-center p-6 text-center">
                                <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-indigo-600 dark:to-indigo-700">
                                    <FileSpreadsheet className="h-8 w-8 text-white" />
                                </div>
                                <div className="mb-2 text-base font-semibold text-indigo-900 md:text-lg dark:text-indigo-200">Perencanaan</div>
                                <div className="mb-1 text-4xl font-extrabold text-indigo-600 md:text-5xl dark:text-indigo-400">
                                    {totalPerencanaanPengadaan ?? 0}
                                </div>
                                <div className="text-xs tracking-wide text-indigo-700 uppercase dark:text-indigo-300">Total Perencanaan</div>
                            </div>
                        </div>

                        {/* Pelaksanaan Pengadaan */}
                        <div className="glass-card bubble-shadow group relative overflow-hidden rounded-3xl border border-teal-300/30 backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-teal-500/20">
                            <div className="absolute inset-0 bg-gradient-to-br from-teal-400/20 to-cyan-400/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100 dark:from-teal-600/20 dark:to-cyan-600/20"></div>
                            <div className="relative z-10 flex flex-col items-center p-6 text-center">
                                <div className="bubble-shadow mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-teal-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 dark:from-teal-600 dark:to-teal-700">
                                    <Truck className="h-8 w-8 text-white" />
                                </div>
                                <div className="mb-2 text-base font-semibold text-teal-900 md:text-lg dark:text-teal-200">Pelaksanaan</div>
                                <div className="mb-1 text-4xl font-extrabold text-teal-600 md:text-5xl dark:text-teal-400">
                                    {totalPelaksanaanPengadaan ?? 0}
                                </div>
                                <div className="text-xs tracking-wide text-teal-700 uppercase dark:text-teal-300">Total Pelaksanaan</div>
                            </div>
                        </div>
                    </div>

                    {/* Pelaksanaan Status Breakdown */}
                    <div className="mt-6 grid auto-rows-min grid-cols-1 gap-4 md:gap-6 lg:grid-cols-3">
                        <div className="glass-card bubble-shadow group rounded-2xl border border-amber-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-amber-500/20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="mb-1 text-xs tracking-wide text-amber-700 uppercase dark:text-amber-300">Pemilihan Penyedia</p>
                                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{pelaksanaanVerifikasiDokumen ?? 0}</p>
                                </div>
                                <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <FileText className="h-6 w-6 text-white" />
                                </div>
                            </div>
                        </div>

                        <div className="glass-card bubble-shadow group rounded-2xl border border-blue-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-blue-500/20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="mb-1 text-xs tracking-wide text-blue-700 uppercase dark:text-blue-300">Serah Terima</p>
                                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{pelaksanaanSerahTerima ?? 0}</p>
                                </div>
                                <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-blue-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <Handshake className="h-6 w-6 text-white" />
                                </div>
                            </div>
                        </div>

                        <div className="glass-card bubble-shadow group rounded-2xl border border-green-300/30 p-4 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-green-500/20">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="mb-1 text-xs tracking-wide text-green-700 uppercase dark:text-green-300">Selesai</p>
                                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">{pelaksanaanSelesai ?? 0}</p>
                                </div>
                                <div className="bubble-shadow flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-green-400 to-green-500 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                                    <CheckCircle className="h-6 w-6 text-white" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transfer Stock & Suppliers Grid */}
                <div className="grid auto-rows-min grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
                    {/* Transfer Stock Section */}
                    <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-6 backdrop-blur-xl dark:border-white/10">
                        <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                            <TrendingUp className="h-6 w-6 text-cyan-600" />
                            Transfer Stok
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="glass-card bubble-shadow rounded-2xl border border-cyan-300/30 p-4 backdrop-blur-xl dark:border-cyan-500/20">
                                <div className="text-center">
                                    <p className="mb-1 text-xs tracking-wide text-cyan-700 uppercase dark:text-cyan-300">Total</p>
                                    <p className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">{totalTransferStok ?? 0}</p>
                                </div>
                            </div>
                            <div className="glass-card bubble-shadow rounded-2xl border border-amber-300/30 p-4 backdrop-blur-xl dark:border-amber-500/20">
                                <div className="text-center">
                                    <p className="mb-1 text-xs tracking-wide text-amber-700 uppercase dark:text-amber-300">Pending</p>
                                    <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{transferPending ?? 0}</p>
                                </div>
                            </div>
                            <div className="glass-card bubble-shadow rounded-2xl border border-green-300/30 p-4 backdrop-blur-xl dark:border-green-500/20">
                                <div className="text-center">
                                    <p className="mb-1 text-xs tracking-wide text-green-700 uppercase dark:text-green-300">Selesai</p>
                                    <p className="text-3xl font-bold text-green-600 dark:text-green-400">{transferSelesai ?? 0}</p>
                                </div>
                            </div>
                            <div className="glass-card bubble-shadow rounded-2xl border border-red-300/30 p-4 backdrop-blur-xl dark:border-red-500/20">
                                <div className="text-center">
                                    <p className="mb-1 text-xs tracking-wide text-red-700 uppercase dark:text-red-300">Ditolak</p>
                                    <p className="text-3xl font-bold text-red-600 dark:text-red-400">{transferDitolak ?? 0}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Suppliers & Financial Section */}
                    <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-6 backdrop-blur-xl dark:border-white/10">
                        <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                            <UserCheck className="h-6 w-6 text-emerald-600" />
                            Vendor & Keuangan
                        </h2>
                        <div className="space-y-4">
                            <div className="glass-card bubble-shadow rounded-2xl border border-emerald-300/30 p-4 backdrop-blur-xl dark:border-emerald-500/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="mb-1 text-xs tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                                            Total Calon Penyedia
                                        </p>
                                        <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totalCalonPenyedia ?? 0}</p>
                                    </div>
                                    <UserCheck className="h-8 w-8 text-emerald-500" />
                                </div>
                            </div>
                            <div className="glass-card bubble-shadow rounded-2xl border border-blue-300/30 p-4 backdrop-blur-xl dark:border-blue-500/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="mb-1 text-xs tracking-wide text-blue-700 uppercase dark:text-blue-300">Total Penawaran</p>
                                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalPenawaran ?? 0}</p>
                                    </div>
                                    <FileText className="h-8 w-8 text-blue-500" />
                                </div>
                            </div>
                            <div className="glass-card bubble-shadow rounded-2xl border border-yellow-300/30 p-4 backdrop-blur-xl dark:border-yellow-500/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="mb-1 text-xs tracking-wide text-yellow-700 uppercase dark:text-yellow-300">Nilai Kontrak</p>
                                        <p className="text-xl font-bold text-yellow-600 dark:text-yellow-400">
                                            Rp {totalNilaiKontrak ? new Intl.NumberFormat('id-ID').format(totalNilaiKontrak) : '0'}
                                        </p>
                                    </div>
                                    <DollarSign className="h-8 w-8 text-yellow-500" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Chart Section */}
                <div className="glass-card bubble-shadow relative min-h-[350px] flex-1 overflow-hidden rounded-3xl border border-white/30 backdrop-blur-xl dark:border-white/10">
                    <div className="glass border-b border-white/20 p-6 dark:border-white/10">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                            <div>
                                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                    <BarChart3 className="mr-2 inline h-6 w-6 text-blue-600" />
                                    Statistik Permintaan Barang
                                </h2>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Data tetap berbasis 30 hari terakhir, dengan filter rentang tanggal
                                </p>
                            </div>

                            <div className="flex flex-col gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => applyQuickRange(7)}
                                        className="rounded-lg border border-blue-300/40 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:border-blue-700/50 dark:bg-blue-900/20 dark:text-blue-300 dark:hover:bg-blue-900/40"
                                    >
                                        7 Hari
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => applyQuickRange(14)}
                                        className="rounded-lg border border-emerald-300/40 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-700/50 dark:bg-emerald-900/20 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
                                    >
                                        14 Hari
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStartDate(minAvailableDate);
                                            setEndDate(maxAvailableDate);
                                        }}
                                        className="rounded-lg border border-violet-300/40 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-700/50 dark:bg-violet-900/20 dark:text-violet-300 dark:hover:bg-violet-900/40"
                                    >
                                        30 Hari
                                    </button>
                                </div>

                                <div className="flex flex-wrap items-end gap-3">
                                    <div className="min-w-[170px] flex-1">
                                        <DatePicker
                                            label="Tanggal Awal"
                                            value={startDate}
                                            onChange={(value) => {
                                                if (typeof value !== 'string') {
                                                    return;
                                                }

                                                if (!value) {
                                                    setStartDate('');

                                                    return;
                                                }

                                                let nextStart = value;

                                                if (minAvailableDate && nextStart < minAvailableDate) {
                                                    nextStart = minAvailableDate;
                                                }

                                                const endLimit = endDate || maxAvailableDate;
                                                if (endLimit && nextStart > endLimit) {
                                                    nextStart = endLimit;
                                                }

                                                setStartDate(nextStart);
                                            }}
                                            labelClassName="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300"
                                            inputClassName="w-full rounded-xl border border-sky-200/60 bg-gradient-to-r from-sky-50 to-blue-50 px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm transition-colors focus:border-sky-400 focus:ring-2 focus:ring-sky-200 dark:border-sky-700/40 dark:from-sky-950/30 dark:to-blue-950/20 dark:text-zinc-100 dark:focus:border-sky-500 dark:focus:ring-sky-900"
                                        />
                                    </div>

                                    <div className="min-w-[170px] flex-1">
                                        <DatePicker
                                            label="Tanggal Akhir"
                                            value={endDate}
                                            onChange={(value) => {
                                                if (typeof value !== 'string') {
                                                    return;
                                                }

                                                if (!value) {
                                                    setEndDate('');

                                                    return;
                                                }

                                                let nextEnd = value;

                                                if (maxAvailableDate && nextEnd > maxAvailableDate) {
                                                    nextEnd = maxAvailableDate;
                                                }

                                                const startLimit = startDate || minAvailableDate;
                                                if (startLimit && nextEnd < startLimit) {
                                                    nextEnd = startLimit;
                                                }

                                                setEndDate(nextEnd);
                                            }}
                                            labelClassName="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300"
                                            inputClassName="w-full rounded-xl border border-violet-200/60 bg-gradient-to-r from-violet-50 to-indigo-50 px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm transition-colors focus:border-violet-400 focus:ring-2 focus:ring-violet-200 dark:border-violet-700/40 dark:from-violet-950/30 dark:to-indigo-950/20 dark:text-zinc-100 dark:focus:border-violet-500 dark:focus:ring-violet-900"
                                        />
                                    </div>

                                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200/60 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-700/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                                        <CalendarDays className="h-4 w-4" />
                                        {filteredStatPermintaan.length} hari ditampilkan
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="w-full min-w-0 overflow-x-auto p-4">
                        {filteredStatPermintaan.length > 0 ? (
                            <PermintaanLineGraph data={filteredStatPermintaan} className="w-full" />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-700">
                                    <PackageSearch className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                                </div>
                                <p className="font-medium text-gray-500 dark:text-gray-400">Tidak ada data pada rentang tanggal ini</p>
                                <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">Coba ubah tanggal awal atau tanggal akhir</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Activity Log Section - Only for Active Admin */}
                {isActiveAdmin && (
                    <div className="relative min-h-[300px] flex-1 overflow-hidden rounded-2xl border border-gray-200/50 bg-white shadow-xl backdrop-blur-sm dark:border-zinc-700/50 dark:bg-zinc-800/80">
                        <div className="relative z-10 border-b border-gray-200/50 bg-gradient-to-r from-purple-50/80 to-pink-50/80 p-6 backdrop-blur-sm dark:border-zinc-700/50 dark:from-purple-950/50 dark:to-pink-950/50">
                            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                🕒 Aktivitas Terbaru Anda
                            </h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">10 aktivitas terakhir Anda di sistem</p>
                        </div>
                        <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '400px' }}>
                            {aktivitas && aktivitas.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-xs md:text-sm">
                                        <thead className="sticky top-0 z-10">
                                            <tr className="bg-gradient-to-r from-purple-100/80 to-pink-100/80 text-gray-700 backdrop-blur-sm dark:from-purple-900/50 dark:to-pink-900/50 dark:text-gray-200">
                                                <th className="rounded-tl-lg px-4 py-3 text-left font-semibold">Waktu</th>
                                                <th className="px-4 py-3 text-left font-semibold">Aksi</th>
                                                <th className="rounded-tr-lg px-4 py-3 text-left font-semibold">Keterangan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                                            {aktivitas.map((item, idx) => {
                                                const getStatusColor = (status: string) => {
                                                    switch (status) {
                                                        case 'success':
                                                            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
                                                        case 'warning':
                                                            return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
                                                        case 'error':
                                                            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
                                                        default:
                                                            return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
                                                    }
                                                };

                                                return (
                                                    <tr
                                                        key={idx}
                                                        className="transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-zinc-700/50"
                                                    >
                                                        <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-gray-300">{item.waktu}</td>
                                                        <td className="px-4 py-3">
                                                            <span
                                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(item.status)}`}
                                                            >
                                                                {item.aksi}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.keterangan}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-700">
                                        <PackageSearch className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <p className="font-medium text-gray-500 dark:text-gray-400">Belum ada aktivitas</p>
                                    <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">Aktivitas Anda akan muncul di sini</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Barang Stok Rendah */}
                <div className="relative min-h-[250px] flex-1 overflow-hidden rounded-2xl border border-red-200/50 bg-white shadow-xl backdrop-blur-sm dark:border-red-900/50 dark:bg-zinc-800/80">
                    <div className="relative z-10 border-b border-red-200/50 bg-gradient-to-r from-red-50/80 to-orange-50/80 p-6 backdrop-blur-sm dark:border-red-700/50 dark:from-red-950/50 dark:to-orange-950/50">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                    <AlertTriangle className="mr-2 inline h-6 w-6 text-orange-600" />
                                    Barang Stok Rendah
                                </h2>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Barang dengan stok di bawah 10 unit</p>
                            </div>
                            {canAccessLowStock && barangStokRendah && barangStokRendah.length > 0 && (
                                <a
                                    href="/persediaan/low-stock-report"
                                    className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors duration-200 hover:bg-orange-700"
                                >
                                    Lihat Detail
                                </a>
                            )}
                        </div>
                    </div>
                    <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '350px' }}>
                        {barangStokRendah && barangStokRendah.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-xs md:text-sm">
                                    <thead className="sticky top-0 z-10">
                                        <tr className="bg-gradient-to-r from-red-100/80 to-orange-100/80 text-gray-700 backdrop-blur-sm dark:from-red-900/50 dark:to-orange-900/50 dark:text-gray-200">
                                            <th className="rounded-tl-lg px-4 py-3 text-left font-semibold">Nama Barang</th>
                                            <th className="px-4 py-3 text-left font-semibold">Merk</th>
                                            <th className="rounded-tr-lg px-4 py-3 text-right font-semibold">Stok</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                                        {barangStokRendah.map((item, idx) => (
                                            <tr key={idx} className="transition-colors duration-150 hover:bg-red-50 dark:hover:bg-red-900/20">
                                                <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{item.nama_barang}</td>
                                                <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.merk}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                            item.stok_tersedia === 0
                                                                ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                                                : item.stok_tersedia < 5
                                                                  ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                                                                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                                        }`}
                                                    >
                                                        {item.stok_tersedia} {item.satuan}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                                    <Check className="h-10 w-10 text-emerald-600" />
                                </div>
                                <p className="font-medium text-gray-500 dark:text-gray-400">Stok aman!</p>
                                <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">Semua barang memiliki stok yang cukup</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid auto-rows-min grid-cols-1 gap-4 md:gap-6 lg:grid-cols-2">
                    <div className="relative min-h-[250px] overflow-hidden rounded-2xl border border-sky-200/60 bg-white shadow-xl backdrop-blur-sm dark:border-sky-900/40 dark:bg-zinc-800/80">
                        <div className="relative z-10 border-b border-sky-200/70 bg-gradient-to-r from-sky-50/80 to-blue-50/80 p-6 backdrop-blur-sm dark:border-sky-700/40 dark:from-sky-950/50 dark:to-blue-950/40">
                            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                <PackagePlus className="mr-2 inline h-6 w-6 text-sky-600" />
                                Top 10 Barang Baru
                            </h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                Menampilkan barang yang ditambahkan dalam 10 hari terakhir
                            </p>
                        </div>
                        <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '350px' }}>
                            {topBarangBaru && topBarangBaru.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-xs md:text-sm">
                                        <thead className="sticky top-0 z-10">
                                            <tr className="bg-gradient-to-r from-sky-100/80 to-blue-100/80 text-gray-700 backdrop-blur-sm dark:from-sky-900/50 dark:to-blue-900/50 dark:text-gray-200">
                                                <th className="rounded-tl-lg px-4 py-3 text-left font-semibold">Nama Barang</th>
                                                <th className="px-4 py-3 text-left font-semibold">Merk</th>
                                                <th className="rounded-tr-lg px-4 py-3 text-left font-semibold">Ditambahkan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                                            {topBarangBaru.map((item, idx) => (
                                                <tr key={idx} className="transition-colors duration-150 hover:bg-sky-50 dark:hover:bg-sky-900/20">
                                                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{item.nama_barang}</td>
                                                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.merk || '-'}</td>
                                                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.tanggal_ditambahkan}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-sky-100 dark:bg-sky-900/40">
                                        <PackagePlus className="h-10 w-10 text-sky-500 dark:text-sky-400" />
                                    </div>
                                    <p className="font-medium text-gray-500 dark:text-gray-400">Belum ada barang baru</p>
                                    <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">
                                        Tidak ada penambahan barang dalam 10 hari terakhir
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="relative min-h-[250px] overflow-hidden rounded-2xl border border-emerald-200/60 bg-white shadow-xl backdrop-blur-sm dark:border-emerald-900/40 dark:bg-zinc-800/80">
                        <div className="relative z-10 border-b border-emerald-200/70 bg-gradient-to-r from-emerald-50/80 to-teal-50/80 p-6 backdrop-blur-sm dark:border-emerald-700/40 dark:from-emerald-950/50 dark:to-teal-950/40">
                            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                <Users className="mr-2 inline h-6 w-6 text-emerald-600" />
                                Top 10 Barang Sering Diminta
                            </h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Berdasarkan intensitas permintaan barang yang disetujui</p>
                        </div>
                        <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '350px' }}>
                            {topBarangSeringDiminta && topBarangSeringDiminta.length > 0 ? (
                                <div className="space-y-2">
                                    {topBarangSeringDiminta.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-4 rounded-lg border border-emerald-100/60 bg-emerald-50/40 p-3 transition-colors hover:bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/30"
                                        >
                                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-sm font-bold text-white">
                                                {idx + 1}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium text-gray-900 dark:text-gray-100">{item.nama_barang}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                                        <Users className="h-10 w-10 text-emerald-500 dark:text-emerald-400" />
                                    </div>
                                    <p className="font-medium text-gray-500 dark:text-gray-400">Belum ada data permintaan</p>
                                    <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">
                                        Data muncul setelah ada permintaan barang yang disetujui
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Permintaan Terbaru */}
                {/* Permintaan Terbaru - Hidden for Guest */}
                {auth?.user?.role !== 'Guest' && (
                    <div className="relative min-h-[250px] flex-1 overflow-hidden rounded-2xl border border-gray-200/50 bg-white shadow-xl backdrop-blur-sm dark:border-zinc-700/50 dark:bg-zinc-800/80">
                        <div className="relative z-10 border-b border-gray-200/50 bg-gradient-to-r from-indigo-50/80 to-purple-50/80 p-6 backdrop-blur-sm dark:border-zinc-700/50 dark:from-indigo-950/50 dark:to-purple-950/50">
                            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                <FileText className="mr-2 inline h-6 w-6 text-blue-600" />
                                Permintaan Terbaru Anda
                            </h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">5 permintaan terakhir yang Anda buat</p>
                        </div>
                        <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '350px' }}>
                            {permintaanTerbaru && permintaanTerbaru.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-xs md:text-sm">
                                        <thead className="sticky top-0 z-10">
                                            <tr className="bg-gradient-to-r from-indigo-100/80 to-purple-100/80 text-gray-700 backdrop-blur-sm dark:from-indigo-900/50 dark:to-purple-900/50 dark:text-gray-200">
                                                <th className="rounded-tl-lg px-4 py-3 text-left font-semibold">Nomor Surat</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-center font-semibold">Banyak Barang</th>
                                                <th className="rounded-tr-lg px-4 py-3 text-center font-semibold">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                                            {permintaanTerbaru.map((item, idx) => {
                                                const getStatusColor = (status: string) => {
                                                    switch (status) {
                                                        case 'Draft':
                                                            return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
                                                        case 'Submit':
                                                            return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
                                                        case 'Approved':
                                                            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
                                                        case 'Ditolak':
                                                            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
                                                        default:
                                                            return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
                                                    }
                                                };

                                                return (
                                                    <tr
                                                        key={idx}
                                                        className="transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-zinc-700/50"
                                                    >
                                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{item.nomor_surat}</td>
                                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.tanggal}</td>
                                                        <td className="px-4 py-3 text-center">
                                                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                                                                {item.jumlah_item}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-center">
                                                            <span
                                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(item.status)}`}
                                                            >
                                                                {item.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-700">
                                        <PackageSearch className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <p className="font-medium text-gray-500 dark:text-gray-400">Belum ada permintaan</p>
                                    <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">Buat permintaan barang pertama Anda</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Transfer Terbaru - Hidden for Guest */}
                {auth?.user?.role !== 'Guest' && (
                    <div className="relative min-h-[250px] flex-1 overflow-hidden rounded-2xl border border-gray-200/50 bg-white shadow-xl backdrop-blur-sm dark:border-zinc-700/50 dark:bg-zinc-800/80">
                        <div className="relative z-10 border-b border-gray-200/50 bg-gradient-to-r from-cyan-50/80 to-teal-50/80 p-6 backdrop-blur-sm dark:border-zinc-700/50 dark:from-cyan-950/50 dark:to-teal-950/50">
                            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 md:text-xl dark:text-zinc-100">
                                <TrendingUp className="mr-2 inline h-6 w-6 text-cyan-600" />
                                Transfer Stok Terbaru
                            </h2>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">5 transfer stok terakhir di sistem</p>
                        </div>
                        <div className="custom-scrollbar relative z-10 overflow-y-auto p-4" style={{ maxHeight: '350px' }}>
                            {transferTerbaru && transferTerbaru.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-xs md:text-sm">
                                        <thead className="sticky top-0 z-10">
                                            <tr className="bg-gradient-to-r from-cyan-100/80 to-teal-100/80 text-gray-700 backdrop-blur-sm dark:from-cyan-900/50 dark:to-teal-900/50 dark:text-gray-200">
                                                <th className="rounded-tl-lg px-4 py-3 text-left font-semibold">ID</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-center font-semibold">Banyak Barang</th>
                                                <th className="rounded-tr-lg px-4 py-3 text-center font-semibold">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
                                            {transferTerbaru.map((item, idx) => {
                                                const getStatusColor = (status: string) => {
                                                    switch (status) {
                                                        case 'Pending':
                                                            return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200';
                                                        case 'Selesai':
                                                            return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
                                                        case 'Ditolak':
                                                            return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
                                                        default:
                                                            return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
                                                    }
                                                };

                                                return (
                                                    <tr
                                                        key={idx}
                                                        className="transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-zinc-700/50"
                                                    >
                                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">#{item.id}</td>
                                                        <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{item.tanggal}</td>
                                                        <td className="px-4 py-3 text-center">
                                                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                                                                {item.jumlah_item}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-center">
                                                            <span
                                                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(item.status)}`}
                                                            >
                                                                {item.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-700">
                                        <TrendingUp className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                                    </div>
                                    <p className="font-medium text-gray-500 dark:text-gray-400">Belum ada transfer stok</p>
                                    <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">Transfer stok akan muncul di sini</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
