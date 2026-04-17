import { Button } from '@/components/ui/button';
import { router } from '@inertiajs/react';
import { AlertCircle, Bell, CheckCircle, ChevronRight, Clock, FileText, Loader2, Package, XCircle } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

interface Notification {
    id: string;
    title: string;
    message: string;
    url: string | null;
    type: string;
    read_at: string | null;
    created_at: string;
}

interface NotificationBellProps {
    unreadCount: number;
}

export function NotificationBell({ unreadCount }: NotificationBellProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        setIsLoading(true);
        setHasError(false);

        fetch(route('notifications.recent', { limit: 5 }))
            .then((res) => res.json())
            .then((data) => {
                setNotifications(data.notifications);
            })
            .catch(() => {
                setHasError(true);
                toast.error('Gagal memuat notifikasi');
            })
            .finally(() => {
                setIsLoading(false);
            });
    }, [isOpen]);

    const handleNotificationClick = (notification: Notification) => {
        router.post(
            route('notifications.read', { id: notification.id }),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setNotifications((prev) =>
                        prev.map((item) => (item.id === notification.id ? { ...item, read_at: item.read_at ?? new Date().toISOString() } : item)),
                    );
                    setIsOpen(false);
                },
                onError: () => {
                    toast.error('Gagal menandai notifikasi sebagai dibaca');
                },
            },
        );
    };

    const getTypeIconAndColor = (type: string): { icon: ReactNode; color: string; title: string } => {
        const typeMap: Record<string, { icon: ReactNode; color: string; title: string }> = {
            form_permintaan: {
                icon: <FileText className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-blue-100 text-blue-600',
                title: 'Form Permintaan',
            },
            usulan_pengadaan: {
                icon: <Clock className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-purple-100 text-purple-600',
                title: 'Usulan Pengadaan',
            },
            perencanaan_pengadaan: {
                icon: <FileText className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-indigo-100 text-indigo-600',
                title: 'Perencanaan Pengadaan',
            },
            pelaksanaan_pengadaan: {
                icon: <Package className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-orange-100 text-orange-600',
                title: 'Pelaksanaan Pengadaan',
            },
            transfer_stok: {
                icon: <Package className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-emerald-100 text-emerald-600',
                title: 'Transfer Stok',
            },
            barang_baru: {
                icon: <Package className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-yellow-100 text-yellow-600',
                title: 'Barang Baru',
            },
            barang_metadata_edit: {
                icon: <AlertCircle className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-amber-100 text-amber-600',
                title: 'Barang Metadata Edit',
            },
            barang_verifikasi: {
                icon: <CheckCircle className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-lime-100 text-lime-600',
                title: 'Barang Verifikasi',
            },
            stok_baru: {
                icon: <Package className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-teal-100 text-teal-600',
                title: 'Stok Baru',
            },
            stok_diverifikasi: {
                icon: <CheckCircle className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-green-100 text-green-600',
                title: 'Stok Diverifikasi',
            },
            stok_verifikasi: {
                icon: <CheckCircle className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-green-100 text-green-600',
                title: 'Stok Verifikasi',
            },
            general: {
                icon: <Bell className="h-4 w-4" aria-hidden="true" />,
                color: 'bg-gray-100 text-gray-600',
                title: 'Notifikasi Umum',
            },
        };

        return typeMap[type] || typeMap.general;
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="relative h-9 w-9 cursor-pointer text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
                    aria-label="Notifikasi"
                >
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[22rem] max-w-[calc(100vw-1.5rem)] overflow-hidden p-0" align="end">
                <div className="border-b px-4 py-3">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Notifikasi Terbaru</h3>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
                        {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua notifikasi sudah dibaca'}
                    </p>
                </div>

                {isLoading && (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                    </div>
                )}

                {hasError && (
                    <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                        <XCircle className="h-8 w-8 text-red-500" />
                        <p className="text-sm text-gray-600 dark:text-zinc-400">Gagal memuat notifikasi</p>
                    </div>
                )}

                {!isLoading && !hasError && notifications.length === 0 && (
                    <div className="py-8 text-center">
                        <p className="text-sm text-gray-500 dark:text-zinc-500">Tidak ada notifikasi</p>
                    </div>
                )}

                {!isLoading && !hasError && notifications.length > 0 && (
                    <div className="max-h-[380px] divide-y overflow-x-hidden overflow-y-auto">
                        {notifications.map((notification) => {
                            const { icon, color, title } = getTypeIconAndColor(notification.type);

                            return (
                                <button
                                    key={notification.id}
                                    onClick={() => handleNotificationClick(notification)}
                                    type="button"
                                    className={`block w-full cursor-pointer border-0 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-zinc-800/80 ${
                                        !notification.read_at ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex min-w-0 flex-1 items-start gap-2">
                                            <div className={`mt-0.5 shrink-0 rounded p-1.5 ${color}`} title={title} aria-label={title}>
                                                {icon}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className={`truncate text-sm font-semibold ${!notification.read_at ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-zinc-300'}`}
                                                >
                                                    {notification.title}
                                                </p>
                                                <p
                                                    className={`mt-0.5 line-clamp-2 text-xs break-words ${!notification.read_at ? 'text-gray-600 dark:text-zinc-400' : 'text-gray-500 dark:text-zinc-500'}`}
                                                >
                                                    {notification.message}
                                                </p>
                                            </div>
                                        </div>
                                        {!notification.read_at && <div className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}

                <div className="border-t px-4 py-2">
                    <button
                        onClick={() => {
                            router.visit('/notifications');
                            setIsOpen(false);
                        }}
                        type="button"
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-blue-100 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-200 hover:text-blue-700 dark:bg-blue-900/40 dark:text-blue-400 dark:hover:bg-blue-900/60 dark:hover:text-blue-300"
                    >
                        <span>Lihat Semua</span>
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
