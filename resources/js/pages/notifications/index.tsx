import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
import relativeTime from 'dayjs/plugin/relativeTime';
import {
    Bell,
    BellOff,
    CheckCheck,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    FileText,
    Package,
    PencilLine,
    ShieldCheck,
    Truck,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { toast } from 'sonner';

dayjs.extend(relativeTime);
dayjs.locale('id');

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Notifikasi', href: '/notifications' }];

interface AppNotification {
    id: string;
    title: string;
    message: string;
    url: string | null;
    type: string;
    read_at: string | null;
    created_at: string;
}

interface PaginatedNotifications {
    data: AppNotification[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
}

interface PageProps {
    notifications: PaginatedNotifications;
    flash?: { success?: string; error?: string };
}

const typeIconMap: Record<string, ReactNode> = {
    form_permintaan: <FileText className="h-5 w-5 text-blue-500" />,
    usulan_pengadaan: <ClipboardCheck className="h-5 w-5 text-fuchsia-500" />,
    perencanaan_pengadaan: <ClipboardCheck className="h-5 w-5 text-indigo-500" />,
    pelaksanaan_pengadaan: <Truck className="h-5 w-5 text-orange-500" />,
    transfer_stok: <Package className="h-5 w-5 text-emerald-500" />,
    barang_baru: <Package className="h-5 w-5 text-cyan-500" />,
    barang_metadata_edit: <PencilLine className="h-5 w-5 text-amber-500" />,
    barang_verifikasi: <ShieldCheck className="h-5 w-5 text-lime-600" />,
    stok_baru: <Package className="h-5 w-5 text-teal-500" />,
    stok_diverifikasi: <CheckCheck className="h-5 w-5 text-lime-600" />,
    stok_verifikasi: <CheckCheck className="h-5 w-5 text-lime-600" />,
    general: <Bell className="h-5 w-5 text-gray-500" />,
};

const notificationTypeOptions = [
    { label: 'Semua Tipe', value: 'all' },
    { label: 'Form Permintaan', value: 'form_permintaan' },
    { label: 'Usulan Pengadaan', value: 'usulan_pengadaan' },
    { label: 'Perencanaan Pengadaan', value: 'perencanaan_pengadaan' },
    { label: 'Pelaksanaan Pengadaan', value: 'pelaksanaan_pengadaan' },
    { label: 'Transfer Stok', value: 'transfer_stok' },
    { label: 'Barang Baru', value: 'barang_baru' },
    { label: 'Perubahan Metadata Barang', value: 'barang_metadata_edit' },
    { label: 'Verifikasi Barang', value: 'barang_verifikasi' },
    { label: 'Stok Baru', value: 'stok_baru' },
    { label: 'Stok Diverifikasi', value: 'stok_diverifikasi' },
] as const;

export default function NotificationsIndex({ notifications }: PageProps) {
    const page = usePage();
    const flash = (page.props.flash ?? {}) as { success?: string; error?: string };

    const currentQuery = new URLSearchParams(page.url.split('?')[1] ?? '');
    const selectedType = currentQuery.get('type') ?? '';
    const selectedTypeFilterValue = selectedType || 'all';

    useEffect(() => {
        if (flash.success) {
            toast.success(flash.success);
        }

        if (flash.error) {
            toast.error(flash.error);
        }
    }, [flash.error, flash.success]);

    function visitNotifications(type: string, pageNumber: number): void {
        const params = new URLSearchParams();

        if (type) {
            params.set('type', type);
        }

        if (pageNumber > 1) {
            params.set('page', String(pageNumber));
        }

        const queryString = params.toString();
        const targetUrl = queryString ? `/notifications?${queryString}` : '/notifications';

        router.visit(targetUrl, {
            preserveState: true,
            preserveScroll: true,
        });
    }

    function handleFilterChange(type: string): void {
        visitNotifications(type === 'all' ? '' : type, 1);
    }

    function handlePageChange(pageNumber: number): void {
        visitNotifications(selectedType, pageNumber);
    }

    function handleNotificationClick(notification: AppNotification): void {
        router.post(
            `/notifications/${notification.id}/read`,
            {},
            {
                preserveScroll: false,
                onError: () => toast.error('Gagal menandai notifikasi'),
            },
        );
    }

    function handleMarkAllRead(): void {
        router.post(
            '/notifications/read-all',
            {},
            {
                onSuccess: () => toast.success('Semua notifikasi ditandai sudah dibaca'),
                onError: () => toast.error('Gagal menandai semua notifikasi'),
            },
        );
    }

    const unreadCount = notifications.data.filter((notification) => !notification.read_at).length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Notifikasi" />

            <div className="mx-auto w-full max-w-[56rem] space-y-6 px-4 py-6 sm:px-6">
                <PageHeader
                    title="Notifikasi"
                    description={`${notifications.total} total notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca di halaman ini` : ''}`}
                    actions={
                        unreadCount > 0 ? (
                            <Button variant="outline" size="sm" onClick={handleMarkAllRead} className="gap-2">
                                <CheckCheck className="h-4 w-4" />
                                Tandai Semua Sudah Dibaca
                            </Button>
                        ) : undefined
                    }
                />

                <div className="glass bubble-shadow min-h-[5.5rem] rounded-2xl border border-white/20 p-4 backdrop-blur-xl dark:border-white/10">
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Filter Tipe</label>
                        <Select value={selectedTypeFilterValue} onValueChange={handleFilterChange}>
                            <SelectTrigger className="h-11 w-full border border-gray-300 bg-white text-sm text-gray-900 sm:w-64 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100">
                                <SelectValue placeholder="Pilih tipe notifikasi" />
                            </SelectTrigger>
                            <SelectContent>
                                {notificationTypeOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {notifications.data.length === 0 ? (
                    <div className="glass bubble-shadow flex h-[26rem] items-center justify-center rounded-2xl border border-white/20 text-center backdrop-blur-xl dark:border-white/10">
                        <div>
                            <BellOff className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                            <p className="text-lg font-medium text-gray-700 dark:text-gray-200">Belum ada notifikasi</p>
                            <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">Notifikasi baru akan muncul di sini</p>
                        </div>
                    </div>
                ) : (
                    <div className="glass bubble-shadow h-[35rem] overflow-hidden rounded-2xl border border-white/20 backdrop-blur-xl dark:border-white/10">
                        <ul className="h-full divide-y divide-gray-200/60 overflow-y-auto dark:divide-zinc-700/60">
                            {notifications.data.map((notification) => {
                                const isClickable = Boolean(notification.url) || !notification.read_at;
                                const content = (
                                    <div className="flex items-start gap-4 px-5 py-4">
                                        <div className="mt-0.5 shrink-0 rounded-full bg-gray-100 p-2 dark:bg-zinc-800">
                                            {typeIconMap[notification.type] ?? typeIconMap.general}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                                <div>
                                                    <h3 className="font-medium text-gray-900 dark:text-white">{notification.title}</h3>
                                                    {notification.message && (
                                                        <p className="mt-1 text-sm text-gray-600 dark:text-zinc-300">{notification.message}</p>
                                                    )}
                                                </div>
                                                <span className="shrink-0 text-xs text-gray-500 dark:text-zinc-400">
                                                    {dayjs(notification.created_at).fromNow()}
                                                </span>
                                            </div>

                                            <div className="mt-2 flex items-center gap-2">
                                                <Badge variant={notification.read_at ? 'secondary' : 'default'} className="text-xs">
                                                    {notification.read_at ? 'Sudah dibaca' : 'Belum dibaca'}
                                                </Badge>
                                                {notification.url && (
                                                    <span className="cursor-pointer text-xs text-blue-500 dark:text-blue-400">
                                                        Klik untuk membuka
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );

                                return (
                                    <li key={notification.id}>
                                        {!isClickable ? (
                                            <div className="bg-white/40 dark:bg-zinc-900/30">{content}</div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleNotificationClick(notification)}
                                                className={`block w-full text-left transition ${
                                                    !notification.read_at
                                                        ? 'bg-blue-50/60 hover:bg-blue-100/60 dark:bg-blue-500/10 dark:hover:bg-blue-500/20'
                                                        : 'bg-white/40 hover:bg-gray-50 dark:bg-zinc-900/30 dark:hover:bg-zinc-800/60'
                                                }`}
                                            >
                                                {content}
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}

                {notifications.last_page > 1 && (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-gray-500 dark:text-zinc-400">
                            Menampilkan {notifications.from ?? 0}-{notifications.to ?? 0} dari {notifications.total} notifikasi
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={notifications.current_page <= 1}
                                onClick={() => handlePageChange(notifications.current_page - 1)}
                                className="gap-1"
                            >
                                <ChevronLeft className="h-4 w-4" />
                                Sebelumnya
                            </Button>
                            <span className="px-2 text-sm text-gray-600 dark:text-zinc-400">
                                {notifications.current_page} / {notifications.last_page}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={notifications.current_page >= notifications.last_page}
                                onClick={() => handlePageChange(notifications.current_page + 1)}
                                className="gap-1"
                            >
                                Selanjutnya
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
