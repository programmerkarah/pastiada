import { PageHeader } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Link } from '@inertiajs/react';
import { BarChart3, Check, Database, FileText, Save, Settings, ShieldAlert, Upload, Users } from 'lucide-react';

interface AdminDashboardProps {
    systemStatus?: {
        maintenance: boolean;
        status: string;
        label: string;
    };
    lastBackup?: {
        filename: string;
        size: number;
        size_formatted: string;
        created_at: string;
        created_at_formatted: string;
    } | null;
    totalUsers?: number;
    lowStockCount?: number;
}

export default function AdminDashboard({ systemStatus, lastBackup, totalUsers, lowStockCount: _lowStockCount }: AdminDashboardProps) {
    const breadcrumbs = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Admin', href: '/admin' },
    ];

    // Debug: Log systemStatus dari backend
    console.log('SystemStatus from backend:', systemStatus);

    // Default system status jika tidak ada data dari backend
    const status = systemStatus || {
        maintenance: false,
        status: 'active',
        label: 'Active',
    };

    const mainFeatures = [
        {
            title: 'Kelola User',
            description: 'Kelola user, role, password, dan email',
            icon: Users,
            href: '/admin/user-management',
            color: 'blue',
        },
        {
            title: 'Bulk Import Barang',
            description: 'Import barang persediaan secara batch',
            icon: Upload,
            href: '/admin/bulk-import',
            color: 'emerald',
        },
        {
            title: 'System Settings',
            description: 'Konfigurasi dan pengaturan sistem',
            icon: Settings,
            href: '/admin/settings',
            color: 'purple',
        },
    ];

    const additionalFeatures = [
        {
            title: 'Database Management',
            description: 'Kelola backup dan restore database',
            icon: Database,
            href: '/admin/database',
            color: 'indigo',
        },
        {
            title: 'System Logs',
            description: 'Lihat log aktivitas sistem',
            icon: ShieldAlert,
            href: '/admin/logs',
            color: 'red',
        },
        {
            title: 'Analytics',
            description: 'Laporan dan statistik sistem',
            icon: BarChart3,
            href: '/admin/analytics',
            color: 'cyan',
        },
    ];

    const iconColorMap: Record<string, string> = {
        blue: 'from-blue-500 to-cyan-500',
        emerald: 'from-emerald-500 to-teal-500',
        purple: 'from-purple-500 to-indigo-500',
        indigo: 'from-indigo-500 to-blue-500',
        red: 'from-red-500 to-orange-500',
        cyan: 'from-cyan-500 to-blue-500',
        orange: 'from-orange-500 to-amber-500',
    };

    const FeatureCard = ({
        title,
        description,
        icon: Icon,
        href,
        color,
    }: {
        title: string;
        description: string;
        icon: any;
        href: string;
        color: string;
    }) => (
        <Link
            href={href}
            className="glass bubble-shadow group relative overflow-hidden rounded-2xl border border-white/30 p-6 transition-all duration-300 hover:scale-105 hover:shadow-xl dark:border-white/10"
        >
            <div className="relative z-10">
                <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${iconColorMap[color]} shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl`}
                >
                    <Icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-gray-100">{title}</h3>
                <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">{description}</p>
                <div className="inline-flex items-center text-sm font-semibold text-blue-600 transition-colors duration-300 group-hover:text-blue-700 dark:text-blue-400 dark:group-hover:text-blue-300">
                    Akses <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1">→</span>
                </div>
            </div>
        </Link>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <div className="space-y-8">
                <PageHeader icon={Settings} title="Admin Dashboard" description="Kelola sistem, user, dan konfigurasi aplikasi" />

                {/* Main Features */}
                <div>
                    <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Fitur Utama</h2>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {mainFeatures.map((feature) => (
                            <FeatureCard key={feature.title} {...feature} />
                        ))}
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="glass-card bubble-shadow rounded-2xl border border-white/30 p-6 transition-all duration-300 hover:shadow-xl dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="flex items-center gap-1 text-sm font-semibold text-gray-600 dark:text-gray-400">
                                    <Users className="h-4 w-4" />
                                    Total Users
                                </p>
                                <p className="mt-3 text-4xl font-bold text-gray-900 dark:text-gray-100">{totalUsers || 0}</p>
                            </div>
                            <Users className="h-12 w-12 text-blue-600 opacity-30 dark:text-blue-400" />
                        </div>
                    </div>
                    <div className="glass-card bubble-shadow rounded-2xl border border-white/30 p-6 transition-all duration-300 hover:shadow-xl dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="flex items-center gap-1 text-sm font-semibold text-gray-600 dark:text-gray-400">
                                    <Check className="h-4 w-4" />
                                    System Status
                                </p>
                                <div className="mt-3 flex items-center gap-2">
                                    <div
                                        className={`h-3 w-3 animate-pulse rounded-full ${status.maintenance ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                    ></div>
                                    <p
                                        className={`text-lg font-bold ${
                                            status.maintenance ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                    >
                                        {status.label}
                                    </p>
                                </div>
                            </div>
                            <ShieldAlert
                                className={`h-12 w-12 opacity-30 ${
                                    status.maintenance ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                            />
                        </div>
                    </div>
                    <div className="glass-card bubble-shadow rounded-2xl border border-white/30 p-6 transition-all duration-300 hover:shadow-xl dark:border-white/10">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="flex items-center gap-1 text-sm font-semibold text-gray-600 dark:text-gray-400">
                                    <Save className="h-4 w-4" />
                                    Last Backup
                                </p>
                                <p className="mt-3 text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {lastBackup ? lastBackup.created_at_formatted : 'No backup yet'}
                                </p>
                                {lastBackup && <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">{lastBackup.size_formatted}</p>}
                            </div>
                            <Database className="h-12 w-12 text-purple-600 opacity-30 dark:text-purple-400" />
                        </div>
                    </div>
                </div>

                {/* Additional Features */}
                <div>
                    <h2 className="mb-6 text-3xl font-bold text-gray-900 dark:text-gray-100">Fitur Lainnya</h2>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {additionalFeatures.map((feature) => (
                            <FeatureCard key={feature.title} {...feature} />
                        ))}
                    </div>
                </div>

                {/* Quick Links */}
                <div className="glass-card bubble-shadow rounded-2xl border border-white/30 p-6 dark:border-white/10">
                    <h3 className="mb-6 text-2xl font-bold text-gray-900 dark:text-gray-100">⚡ Quick Links</h3>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <Link
                            href="/admin/user-management"
                            className="glass bubble-shadow rounded-xl border border-white/20 p-4 text-center transition-all duration-300 hover:scale-105 hover:shadow-lg dark:border-white/10"
                        >
                            <p className="flex items-center justify-center gap-1 text-sm font-bold text-blue-700 dark:text-blue-300">
                                <Users className="h-4 w-4" />
                                Manage Roles
                            </p>
                        </Link>
                        <Link
                            href="/admin/bulk-import"
                            className="glass bubble-shadow rounded-xl border border-white/20 p-4 text-center transition-all duration-300 hover:scale-105 hover:shadow-lg dark:border-white/10"
                        >
                            <p className="flex items-center justify-center gap-1 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                                <Upload className="h-4 w-4" />
                                Import Barang
                            </p>
                        </Link>
                        <Link
                            href="/admin/database"
                            className="glass bubble-shadow rounded-xl border border-white/20 p-4 text-center transition-all duration-300 hover:scale-105 hover:shadow-lg dark:border-white/10"
                        >
                            <p className="flex items-center justify-center gap-1 text-sm font-bold text-indigo-700 dark:text-indigo-300">
                                <Database className="h-4 w-4" />
                                Database
                            </p>
                        </Link>
                        <Link
                            href="/admin/logs"
                            className="glass bubble-shadow rounded-xl border border-white/20 p-4 text-center transition-all duration-300 hover:scale-105 hover:shadow-lg dark:border-white/10"
                        >
                            <p className="flex items-center justify-center gap-1 text-sm font-bold text-red-700 dark:text-red-300">
                                <FileText className="h-4 w-4" />
                                System Logs
                            </p>
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
