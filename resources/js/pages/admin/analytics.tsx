import { PageHeader } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { BarChart3, FileText, Package, TrendingUp, Users } from 'lucide-react';

interface AnalyticsPageProps {
    totalPermintaan: number;
    totalBarang: number;
    totalUser: number;
    approvalRate: number;
    permintaanData: Array<{ bulan: string; total: number; approved: number; rejected: number }>;
    userRoleData: Array<{ name: string; value: number }>;
    barangKategoriData: Array<{ kategori: string; jumlah: number }>;
    activityData: Array<{ hari: string; permintaan: number; barang: number; user: number }>;
}

export default function AnalyticsPage({
    totalPermintaan,
    totalBarang,
    totalUser,
    approvalRate,
    permintaanData,
    userRoleData,
    barangKategoriData,
    activityData,
}: AnalyticsPageProps) {
    const breadcrumbs = [
        { title: 'Admin', href: '/admin' },
        { title: 'Analytics', href: '/admin/analytics' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Analytics" />

            <div className="space-y-8">
                <PageHeader icon={BarChart3} title="Analytics & Reports" description="Laporan dan statistik sistem secara real-time" />

                {/* KPI Cards */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Permintaan</p>
                                <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{totalPermintaan}</p>
                                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Data dari database</p>
                            </div>
                            <FileText className="h-12 w-12 text-blue-500 opacity-20" />
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Barang</p>
                                <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{totalBarang}</p>
                                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Barang aktif</p>
                            </div>
                            <Package className="h-12 w-12 text-emerald-500 opacity-20" />
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total User</p>
                                <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{totalUser}</p>
                                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Pengguna sistem</p>
                            </div>
                            <Users className="h-12 w-12 text-purple-500 opacity-20" />
                        </div>
                    </div>

                    <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Approval Rate</p>
                                <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{approvalRate}%</p>
                                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">Permintaan diterima</p>
                            </div>
                            <TrendingUp className="h-12 w-12 text-cyan-500 opacity-20" />
                        </div>
                    </div>
                </div>

                {/* Permintaan Trend */}
                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                    <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Permintaan 6 Bulan Terakhir</h3>
                    <div className="space-y-4">
                        {permintaanData.map((item) => {
                            const maxData = Math.max(...permintaanData.map((d) => d.total));
                            return (
                                <div key={item.bulan}>
                                    <div className="mb-2 flex justify-between">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.bulan}</span>
                                        <div className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                            Total: {item.total} | Approved: {item.approved} | Rejected: {item.rejected}
                                        </div>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-zinc-700">
                                        <div
                                            className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-600"
                                            style={{ width: `${maxData > 0 ? (item.total / maxData) * 100 : 0}%` }}
                                        ></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* User Role Distribution */}
                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                    <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Distribusi User Role</h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                        {userRoleData.map((item, index) => {
                            const colors = [
                                'bg-blue-500 dark:bg-blue-600',
                                'bg-emerald-500 dark:bg-emerald-600',
                                'bg-orange-500 dark:bg-orange-600',
                                'bg-purple-500 dark:bg-purple-600',
                            ];
                            const total = userRoleData.reduce((sum, d) => sum + d.value, 0);
                            const percentage = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0';
                            return (
                                <div key={index} className="text-center">
                                    <div
                                        className={`h-20 w-20 rounded-full ${colors[index]} mx-auto mb-3 flex items-center justify-center text-xl font-bold text-white`}
                                    >
                                        {percentage}%
                                    </div>
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.name}</p>
                                    <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{item.value} users</p>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Activity Chart */}
                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                    <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Aktivitas Per Hari (7 Hari Terakhir)</h3>
                    <div className="space-y-4">
                        {activityData.map((item) => {
                            const maxValue = Math.max(...activityData.map((d) => Math.max(d.permintaan, d.barang, d.user)));
                            return (
                                <div key={item.hari}>
                                    <div className="mb-2 flex justify-between">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.hari}</span>
                                        <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                                            P: {item.permintaan} | B: {item.barang} | U: {item.user}
                                        </span>
                                    </div>
                                    <div className="flex h-8 gap-1 overflow-hidden rounded-lg">
                                        <div
                                            className="rounded-l-lg bg-blue-500 dark:bg-blue-600"
                                            style={{ width: `${maxValue > 0 ? (item.permintaan / maxValue) * 100 : 0}%` }}
                                            title={`Permintaan: ${item.permintaan}`}
                                        ></div>
                                        <div
                                            className="bg-emerald-500 dark:bg-emerald-600"
                                            style={{ width: `${maxValue > 0 ? (item.barang / maxValue) * 100 : 0}%` }}
                                            title={`Barang: ${item.barang}`}
                                        ></div>
                                        <div
                                            className="rounded-r-lg bg-purple-500 dark:bg-purple-600"
                                            style={{ width: `${maxValue > 0 ? (item.user / maxValue) * 100 : 0}%` }}
                                            title={`User: ${item.user}`}
                                        ></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-6 flex gap-6 text-sm">
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 rounded bg-blue-500 dark:bg-blue-600"></div>
                            <span className="text-gray-600 dark:text-gray-400">Permintaan</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 rounded bg-emerald-500 dark:bg-emerald-600"></div>
                            <span className="text-gray-600 dark:text-gray-400">Barang</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 rounded bg-purple-500 dark:bg-purple-600"></div>
                            <span className="text-gray-600 dark:text-gray-400">User</span>
                        </div>
                    </div>
                </div>

                {/* Kategori Barang */}
                <div className="glass-card bubble-shadow rounded-xl border border-white/30 p-6 dark:border-white/10">
                    <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Barang Berdasarkan Kategori</h3>
                    {barangKategoriData.length > 0 ? (
                        <div className="space-y-4">
                            {barangKategoriData.map((item, index) => {
                                const maxJumlah = Math.max(...barangKategoriData.map((d) => d.jumlah));
                                return (
                                    <div key={index}>
                                        <div className="mb-2 flex justify-between">
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                {item.kategori || 'Uncategorized'}
                                            </span>
                                            <span className="text-sm font-bold text-gray-900 dark:text-gray-100">{item.jumlah} items</span>
                                        </div>
                                        <div className="h-3 w-full rounded-full bg-gray-200 dark:bg-zinc-700">
                                            <div
                                                className="h-3 rounded-full bg-gradient-to-r from-cyan-500 to-cyan-600"
                                                style={{ width: `${maxJumlah > 0 ? (item.jumlah / maxJumlah) * 100 : 0}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="py-8 text-center text-gray-600 dark:text-gray-400">Tidak ada data barang</div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
