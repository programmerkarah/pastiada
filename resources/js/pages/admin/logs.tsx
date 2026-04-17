import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { Check, Clock, FileText, Search, ShieldAlert, User } from 'lucide-react';
import { useState } from 'react';

interface Log {
    id: number;
    timestamp: string;
    user: string;
    action: string;
    type: string;
    description: string;
    status: string;
    ip_address?: string;
}

interface LogsPageProps {
    logs: {
        data: Log[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{
            url: string | null;
            label: string;
            active: boolean;
        }>;
    };
    statistics: {
        success: number;
        warning: number;
        error: number;
    };
    filters: {
        type: string;
        search: string;
    };
}

export default function SystemLogsPage({ logs, statistics, filters }: LogsPageProps) {
    const breadcrumbs = [
        { title: 'Admin', href: '/admin' },
        { title: 'System Logs', href: '/admin/logs' },
    ];

    const [searchTerm, setSearchTerm] = useState(filters.search);
    const [filterType, setFilterType] = useState(filters.type);

    const handleFilter = () => {
        router.get(
            '/admin/logs',
            {
                type: filterType,
                search: searchTerm,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    const logsData = logs.data || [];

    const getTypeColor = (type: string) => {
        const colors: Record<string, string> = {
            auth: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
            barang: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
            user: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
            permintaan: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
            system: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300',
            usulan_pengadaan: 'bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300',
            perencanaan_pengadaan: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
            pelaksanaan_pengadaan: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
            transfer_stok: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300',
            persediaan: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300',
            security: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
            database: 'bg-slate-100 dark:bg-slate-900/30 text-slate-700 dark:text-slate-300',
            export: 'bg-lime-100 dark:bg-lime-900/30 text-lime-700 dark:text-lime-300',
            import: 'bg-fuchsia-100 dark:bg-fuchsia-900/30 text-fuchsia-700 dark:text-fuchsia-300',
            error: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
            general: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300',
        };
        return colors[type] || 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300';
    };

    const getStatusIcon = (status: string) => {
        if (status === 'success') return <Check className="inline h-4 w-4" />;
        if (status === 'error') return '✕';
        return '!';
    };

    const getStatusColor = (status: string) => {
        if (status === 'success') return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20';
        if (status === 'error') return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
        return 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20';
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="System Logs" />

            <div className="space-y-8">
                {/* Page Header */}
                <div className="rounded-xl bg-gradient-to-r from-red-600 to-red-800 p-8 text-white shadow-lg dark:from-red-900 dark:to-red-950">
                    <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-white/20 p-4 dark:bg-white/10">
                            <ShieldAlert className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold">System Logs</h1>
                            <p className="mt-2 text-red-100">Pantau aktivitas dan audit trail sistem</p>
                        </div>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Events</p>
                        <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{logs.total}</p>
                    </div>
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Success</p>
                        <p className="mt-2 text-3xl font-bold text-emerald-600 dark:text-emerald-400">{statistics.success}</p>
                    </div>
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Warnings</p>
                        <p className="mt-2 text-3xl font-bold text-yellow-600 dark:text-yellow-400">{statistics.warning}</p>
                    </div>
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Errors</p>
                        <p className="mt-2 text-3xl font-bold text-red-600 dark:text-red-400">{statistics.error}</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="space-y-4 rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                    <div className="flex flex-col gap-4 md:flex-row">
                        <div className="flex-1">
                            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Cari</label>
                            <div className="relative">
                                <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 transform text-gray-400" />
                                <Input
                                    type="text"
                                    placeholder="Cari user, action, atau deskripsi..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Filter Type</label>
                            <Select value={filterType} onValueChange={setFilterType}>
                                <SelectTrigger className="w-full border-2 border-gray-300 bg-white dark:border-zinc-600 dark:bg-zinc-700">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="auth">Authentication</SelectItem>
                                    <SelectItem value="barang">Barang</SelectItem>
                                    <SelectItem value="user">User</SelectItem>
                                    <SelectItem value="permintaan">Permintaan</SelectItem>
                                    <SelectItem value="usulan_pengadaan">Usulan Pengadaan</SelectItem>
                                    <SelectItem value="perencanaan_pengadaan">Perencanaan Pengadaan</SelectItem>
                                    <SelectItem value="pelaksanaan_pengadaan">Pelaksanaan Pengadaan</SelectItem>
                                    <SelectItem value="transfer_stok">Transfer Stok</SelectItem>
                                    <SelectItem value="persediaan">Persediaan</SelectItem>
                                    <SelectItem value="system">System</SelectItem>
                                    <SelectItem value="security">Security</SelectItem>
                                    <SelectItem value="database">Database</SelectItem>
                                    <SelectItem value="export">Export</SelectItem>
                                    <SelectItem value="import">Import</SelectItem>
                                    <SelectItem value="error">Error</SelectItem>
                                    <SelectItem value="general">General</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-end">
                            <button
                                onClick={handleFilter}
                                className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white transition hover:bg-blue-700"
                            >
                                Filter
                            </button>
                        </div>
                    </div>
                </div>

                {/* Logs List */}
                <div className="space-y-3">
                    {logsData.length > 0 ? (
                        logsData.map((log) => (
                            <div
                                key={log.id}
                                className="rounded-xl border-2 border-gray-200 bg-white p-5 shadow-lg transition-shadow hover:shadow-lg dark:border-zinc-700 dark:bg-zinc-800"
                            >
                                <div className="flex items-start gap-4">
                                    <div
                                        className={`${getStatusColor(log.status)} flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-lg font-bold`}
                                    >
                                        {getStatusIcon(log.status)}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <div className="mb-2 flex items-center gap-3">
                                                    <h4 className="font-semibold text-gray-900 dark:text-gray-100">{log.action}</h4>
                                                    <span className={`${getTypeColor(log.type)} rounded-full px-3 py-1 text-xs font-medium`}>
                                                        {log.type}
                                                    </span>
                                                </div>
                                                <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">{log.description}</p>
                                                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-500">
                                                    <div className="flex items-center gap-1">
                                                        <User className="h-4 w-4" />
                                                        {log.user}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <Clock className="h-4 w-4" />
                                                        {log.timestamp}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="rounded-xl border-2 border-gray-200 bg-white p-12 text-center shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                            <FileText className="mx-auto mb-4 h-16 w-16 text-gray-300 dark:text-gray-600" />
                            <p className="text-gray-600 dark:text-gray-400">Tidak ada log yang sesuai dengan filter</p>
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {logsData.length > 0 && (
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <div className="flex items-center justify-between">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                Menampilkan{' '}
                                <span className="font-semibold text-gray-900 dark:text-gray-100">{(logs.current_page - 1) * logs.per_page + 1}</span>{' '}
                                -{' '}
                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                    {Math.min(logs.current_page * logs.per_page, logs.total)}
                                </span>{' '}
                                dari <span className="font-semibold text-gray-900 dark:text-gray-100">{logs.total}</span> log
                            </div>
                            <div className="flex gap-2">
                                {logs.links.map((link, index) => (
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
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
