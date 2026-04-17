import notificationBellSound from '@/assets/sounds/notification-bell.mp3';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Icon } from '@/components/icon';
import { NotificationBell } from '@/components/notification-bell';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { navigationMenuTriggerStyle } from '@/components/ui/navigation-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle,
    ClipboardCheck,
    FileBarChart2,
    FilePlus,
    FileSpreadsheet,
    FileText,
    Fuel,
    LayoutGrid,
    Menu,
    NotebookTabs,
    Package,
    PackageSearch,
    Settings,
    ShieldUser,
    Truck,
    Upload,
    Warehouse,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import AppLogo from './app-logo';
import AppLogoIcon from './app-logo-icon';

/* eslint-disable react-hooks/exhaustive-deps */
const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutGrid,
    },
    {
        title: 'Persediaan',
        icon: PackageSearch,
        children: [
            {
                title: 'Stok Persediaan',
                href: '/stok-barang',
                icon: NotebookTabs,
            },
            {
                title: 'Form Permintaan',
                href: '/permintaan',
                icon: FilePlus,
            },

            {
                title: 'Atur Stok Rendah',
                href: '/persediaan/low-stock-thresholds',
                icon: AlertTriangle,
            },

            {
                title: 'Tambah Barang Persediaan',
                href: '/admin/create',
                icon: Warehouse,
            },
        ],
    },
    {
        title: 'Pengadaan Barang',
        icon: Fuel,
        children: [
            {
                title: 'Usulan Pengadaan',
                href: '/usulan-pengadaan',
                icon: FileText,
            },
            {
                title: 'Review Usulan (PPK)',
                href: '/ppk/usulan',
                icon: ClipboardCheck,
            },
            {
                title: 'Perencanaan Pengadaan',
                href: '/perencanaan-pengadaan',
                icon: FileSpreadsheet,
            },
            {
                title: 'Pelaksanaan Pengadaan',
                href: '/pelaksanaan-pengadaan',
                icon: Truck,
            },
            {
                title: 'Transfer Stok',
                href: '/transfer-stok',
                icon: Package,
            },
            {
                title: 'Verifikasi Transfer',
                href: '/verifikasi-transfer',
                icon: CheckCircle,
            },
        ],
    },
    {
        title: 'Report',
        icon: FileBarChart2,
        children: [
            {
                title: 'Laporan Stok Bulanan',
                href: '/persediaan/monthly-stock-report',
                icon: FileBarChart2,
            },
        ],
    },
    {
        title: 'Admin',
        icon: ShieldUser,
        children: [
            {
                title: 'Dashboard Admin',
                href: '/admin',
                icon: LayoutGrid,
            },
            {
                title: 'Kelola User',
                href: '/admin/user-management',
                icon: ShieldUser,
            },
            {
                title: 'Bulk Import',
                href: '/admin/bulk-import',
                icon: Upload,
            },
            {
                title: 'Settings',
                href: '/admin/settings',
                icon: Settings,
            },
        ],
    },
];

const rightNavItems: NavItem[] = [];

const activeItemStyles =
    'text-blue-700 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/50 dark:to-blue-800/30 dark:text-blue-200 font-semibold border border-blue-600 dark:border-blue-400 shadow-sm';

interface AppHeaderProps {
    breadcrumbs?: BreadcrumbItem[];
}

export function AppHeader({ breadcrumbs = [] }: AppHeaderProps) {
    const page = usePage<SharedData>();
    const { auth, unreadNotificationsCount, latestUnreadNotificationId, justLoggedIn } = page.props;
    const getInitials = useInitials();

    const user = auth?.user;
    const userRole = user?.role || '';
    const isAdmin = userRole === 'Admin';
    const isOperator = userRole === 'Operator';
    const isPPK = userRole === 'PPK';
    const isPejabatPengadaan = userRole === 'Pejabat Pengadaan';
    const isVerifikator = userRole === 'Verifikator';
    const isUser = userRole === 'User';
    const isGuest = userRole === 'Guest';
    const [liveUnreadCount, setLiveUnreadCount] = useState(Number(unreadNotificationsCount ?? 0));
    const previousUnreadCountRef = useRef(Number(unreadNotificationsCount ?? 0));
    const latestUnreadNotificationIdRef = useRef<string | null>(latestUnreadNotificationId ?? null);
    const hasSyncedUnreadRef = useRef(false);
    const notificationSoundRef = useRef<HTMLAudioElement | null>(null);
    const audioUnlockedRef = useRef(false);
    const autoplayAttemptInFlightRef = useRef(false);
    const pendingSoundPlaysRef = useRef(justLoggedIn && Number(unreadNotificationsCount ?? 0) > 0 ? 1 : 0);
    const firstPendingQueuedAtRef = useRef<number | null>(justLoggedIn && Number(unreadNotificationsCount ?? 0) > 0 ? performance.now() : null);
    const notificationDebugEnabled =
        import.meta.env.DEV || (typeof window !== 'undefined' && window.localStorage.getItem('debug_notification_sound') === '1');

    const logNotificationDebug = (...args: unknown[]) => {
        if (!notificationDebugEnabled) {
            return;
        }

        console.log('[NotificationSound]', ...args);
    };

    const createNotificationAudio = () => {
        const audio = new Audio(notificationBellSound);
        audio.preload = 'auto';

        return audio;
    };

    const ensureNotificationAudio = () => {
        if (!notificationSoundRef.current) {
            notificationSoundRef.current = createNotificationAudio();
            notificationSoundRef.current.load();
            logNotificationDebug('audio-created-on-demand');
        }

        return notificationSoundRef.current;
    };

    const tryFlushPendingWithoutGesture = (source: string) => {
        if (pendingSoundPlaysRef.current <= 0 || autoplayAttemptInFlightRef.current) {
            return;
        }

        const audio = ensureNotificationAudio();
        if (!audio) {
            return;
        }

        const pendingPlays = pendingSoundPlaysRef.current;
        const queuedAt = firstPendingQueuedAtRef.current;
        const delayFromQueueMs = queuedAt ? Math.round(performance.now() - queuedAt) : 0;

        autoplayAttemptInFlightRef.current = true;
        audio.currentTime = 0;

        logNotificationDebug('autoplay-attempt', {
            source,
            pendingPlays,
            delayFromQueueMs,
        });

        void audio
            .play()
            .then(() => {
                audioUnlockedRef.current = true;
                pendingSoundPlaysRef.current = 0;
                firstPendingQueuedAtRef.current = null;

                logNotificationDebug('autoplay-success', {
                    source,
                    pendingPlays,
                    delayFromQueueMs,
                });

                if (pendingPlays > 1) {
                    playNotificationSound(pendingPlays - 1);
                }
            })
            .catch((error) => {
                logNotificationDebug('autoplay-blocked', {
                    source,
                    error,
                });
            })
            .finally(() => {
                autoplayAttemptInFlightRef.current = false;
            });
    };

    const playNotificationSound = (times: number = 1) => {
        const totalPlays = Math.max(1, times);

        if (!audioUnlockedRef.current) {
            pendingSoundPlaysRef.current += totalPlays;
            if (firstPendingQueuedAtRef.current === null) {
                firstPendingQueuedAtRef.current = performance.now();
            }
            logNotificationDebug('queued-before-unlock', {
                totalPlays,
                pending: pendingSoundPlaysRef.current,
            });

            tryFlushPendingWithoutGesture('new-notification');

            return;
        }

        const playOnce = (remaining: number) => {
            const audio = ensureNotificationAudio();
            if (!audio) {
                logNotificationDebug('skip-play-audio-missing');
                return;
            }

            const queuedAt = firstPendingQueuedAtRef.current;
            const delayFromQueueMs = queuedAt ? Math.round(performance.now() - queuedAt) : 0;
            audio.currentTime = 0;

            logNotificationDebug('play', {
                remaining,
                totalPlays,
                delayFromQueueMs,
                unreadCount: previousUnreadCountRef.current,
            });

            void audio
                .play()
                .then(() => {
                    firstPendingQueuedAtRef.current = null;
                })
                .catch((error) => {
                    logNotificationDebug('play-error', {
                        error,
                    });
                });

            if (remaining > 1) {
                window.setTimeout(() => playOnce(remaining - 1), 220);
            }
        };

        playOnce(totalPlays);
    };

    useEffect(() => {
        logNotificationDebug('init', {
            justLoggedIn,
            initialUnreadCount: Number(unreadNotificationsCount ?? 0),
            pending: pendingSoundPlaysRef.current,
        });

        const nextCount = Number(unreadNotificationsCount ?? 0);
        const nextLatestUnreadNotificationId = latestUnreadNotificationId ?? null;

        const hasNewUnreadNotificationById =
            nextLatestUnreadNotificationId !== null && nextLatestUnreadNotificationId !== latestUnreadNotificationIdRef.current;

        if (hasSyncedUnreadRef.current && (nextCount > previousUnreadCountRef.current || hasNewUnreadNotificationById)) {
            logNotificationDebug('sync-trigger-play', {
                previousCount: previousUnreadCountRef.current,
                nextCount,
                hasNewUnreadNotificationById,
            });
            playNotificationSound(Math.max(1, nextCount - previousUnreadCountRef.current));
        }

        setLiveUnreadCount(nextCount);
        previousUnreadCountRef.current = nextCount;
        latestUnreadNotificationIdRef.current = nextLatestUnreadNotificationId;
        hasSyncedUnreadRef.current = true;
    }, [latestUnreadNotificationId, unreadNotificationsCount]);

    useEffect(() => {
        ensureNotificationAudio();
        logNotificationDebug('audio-created-and-preloaded');

        return () => {
            if (notificationSoundRef.current) {
                notificationSoundRef.current.pause();
                notificationSoundRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (!justLoggedIn || pendingSoundPlaysRef.current <= 0) {
            return;
        }

        tryFlushPendingWithoutGesture('first-login');
    }, [justLoggedIn]);

    useEffect(() => {
        const unlockAudio = () => {
            const audio = ensureNotificationAudio();
            if (!audio) {
                logNotificationDebug('unlock-skip-audio-missing');
                return;
            }

            logNotificationDebug('unlock-start', {
                pending: pendingSoundPlaysRef.current,
            });

            if (pendingSoundPlaysRef.current > 0) {
                const pendingPlays = pendingSoundPlaysRef.current;
                pendingSoundPlaysRef.current = 0;
                logNotificationDebug('unlock-flush-pending-immediate', {
                    pendingPlays,
                });

                const queuedAt = firstPendingQueuedAtRef.current;
                const delayFromQueueMs = queuedAt ? Math.round(performance.now() - queuedAt) : 0;
                audio.currentTime = 0;

                void audio
                    .play()
                    .then(() => {
                        audioUnlockedRef.current = true;
                        firstPendingQueuedAtRef.current = null;
                        logNotificationDebug('unlock-immediate-play-success', {
                            pendingPlays,
                            delayFromQueueMs,
                        });

                        if (pendingPlays > 1) {
                            playNotificationSound(pendingPlays - 1);
                        }
                    })
                    .catch((error) => {
                        pendingSoundPlaysRef.current += pendingPlays;
                        audioUnlockedRef.current = false;
                        logNotificationDebug('unlock-immediate-play-error', {
                            error,
                            restoredPending: pendingSoundPlaysRef.current,
                        });
                    });

                return;
            }

            const originalVolume = audio.volume;
            audio.volume = 0;
            void audio
                .play()
                .then(() => {
                    audioUnlockedRef.current = true;
                    audio.pause();
                    audio.currentTime = 0;
                    logNotificationDebug('unlock-success', {
                        pending: pendingSoundPlaysRef.current,
                    });
                })
                .catch((error) => {
                    audioUnlockedRef.current = false;
                    logNotificationDebug('unlock-error', {
                        error,
                    });
                })
                .finally(() => {
                    audio.volume = originalVolume;
                });
        };

        const unlockOptions: AddEventListenerOptions = { once: true, passive: true };

        window.addEventListener('pointerdown', unlockAudio, unlockOptions);
        window.addEventListener('touchstart', unlockAudio, unlockOptions);
        window.addEventListener('keydown', unlockAudio, { once: true });
        window.addEventListener('click', unlockAudio, unlockOptions);

        return () => {
            window.removeEventListener('pointerdown', unlockAudio);
            window.removeEventListener('touchstart', unlockAudio);
            window.removeEventListener('keydown', unlockAudio);
            window.removeEventListener('click', unlockAudio);
        };
    }, []);

    useEffect(() => {
        if (!user || isGuest) {
            return;
        }

        const intervalId = window.setInterval(async () => {
            try {
                const response = await fetch(route('notifications.unread_count'), {
                    cache: 'no-store',
                    credentials: 'same-origin',
                    headers: {
                        Accept: 'application/json',
                        'Cache-Control': 'no-cache',
                        Pragma: 'no-cache',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });

                if (!response.ok) {
                    return;
                }

                const payload = (await response.json()) as { count?: number; latest_unread_notification_id?: string | null };
                const nextCount = Number(payload.count ?? 0);
                const nextLatestUnreadNotificationId = payload.latest_unread_notification_id ?? null;
                const hasNewUnreadNotificationById =
                    nextLatestUnreadNotificationId !== null && nextLatestUnreadNotificationId !== latestUnreadNotificationIdRef.current;

                if (nextCount > previousUnreadCountRef.current || hasNewUnreadNotificationById) {
                    logNotificationDebug('polling-trigger-play', {
                        previousCount: previousUnreadCountRef.current,
                        nextCount,
                        hasNewUnreadNotificationById,
                    });
                    playNotificationSound(Math.max(1, nextCount - previousUnreadCountRef.current));
                }

                previousUnreadCountRef.current = nextCount;
                latestUnreadNotificationIdRef.current = nextLatestUnreadNotificationId;
                setLiveUnreadCount(nextCount);
            } catch {
                // Ignore polling failures and try again on the next interval.
            }
        }, 15000);

        return () => window.clearInterval(intervalId);
    }, [isGuest, user]);

    useEffect(() => {
        const updateTitle = () => {
            const baseTitle = document.title.replace(/^\(\d+\)\s*/, '');
            document.title = liveUnreadCount > 0 ? `(${liveUnreadCount}) ${baseTitle}` : baseTitle;
        };

        const frameId = window.requestAnimationFrame(updateTitle);

        return () => window.cancelAnimationFrame(frameId);
    }, [liveUnreadCount, page.url]);

    // Helper function untuk filter menu Pengadaan Barang berdasarkan role
    const filterPengadaanMenu = (children: NavItem[]): NavItem[] => {
        if (isAdmin) {
            // Admin: Akses semua fitur
            return children;
        }

        if (isOperator) {
            // Operator: Usulan Pengadaan (view only), Transfer Stok
            return children.filter((child) => child.title === 'Usulan Pengadaan' || child.title === 'Transfer Stok');
        }

        if (isPejabatPengadaan) {
            // Pejabat Pengadaan: Usulan Pengadaan (view only), Perencanaan Pengadaan, Pelaksanaan Pengadaan, Transfer Stok
            return children.filter(
                (child) =>
                    child.title === 'Usulan Pengadaan' ||
                    child.title === 'Perencanaan Pengadaan' ||
                    child.title === 'Pelaksanaan Pengadaan' ||
                    child.title === 'Transfer Stok',
            );
        }

        if (isPPK) {
            // PPK: Usulan Pengadaan (view only), Review Usulan (PPK), Perencanaan Pengadaan (redirect to PPK review), Pelaksanaan Pengadaan
            return children
                .filter(
                    (child) =>
                        child.title === 'Usulan Pengadaan' ||
                        child.title === 'Review Usulan (PPK)' ||
                        child.title === 'Perencanaan Pengadaan' ||
                        child.title === 'Pelaksanaan Pengadaan',
                )
                .map((child) =>
                    child.title === 'Perencanaan Pengadaan' ? { ...child, title: 'Review Perencanaan', href: '/ppk/perencanaan' } : child,
                );
        }

        if (isUser) {
            // User: Usulan Pengadaan (create & view own)
            return children.filter((child) => child.title === 'Usulan Pengadaan');
        }

        if (isVerifikator) {
            // Verifikator: Usulan Pengadaan (view only), Verifikasi Transfer
            return children.filter((child) => child.title === 'Usulan Pengadaan' || child.title === 'Verifikasi Transfer');
        }

        // Default: Hanya Usulan Pengadaan (view only)
        return children.filter((child) => child.title === 'Usulan Pengadaan');
    };

    let filteredMainNavItems: NavItem[] = [];
    if (isGuest) {
        filteredMainNavItems = [
            {
                title: 'Dashboard',
                href: '/dashboard',
                icon: LayoutGrid,
            },
            {
                title: 'Stok Barang',
                href: '/stok-barang',
                icon: NotebookTabs,
            },
        ];
    } else {
        filteredMainNavItems = mainNavItems
            .map((item) => {
                // Filter menu Persediaan
                if (item.title === 'Persediaan' && item.children) {
                    return {
                        ...item,
                        children: item.children.filter((child) => {
                            // Tambah Barang Persediaan & Atur Stok Rendah: Hanya Admin dan Operator
                            if (child.title === 'Tambah Barang Persediaan' || child.title === 'Atur Stok Rendah') {
                                return isAdmin || isOperator;
                            }
                            // Form Permintaan: Sembunyikan dari PPK dan Pejabat Pengadaan
                            if (child.title === 'Form Permintaan') {
                                return !isPPK && !isPejabatPengadaan;
                            }
                            return true;
                        }),
                    };
                }

                // Filter menu Pengadaan Barang
                if (item.title === 'Pengadaan Barang' && item.children) {
                    const filteredChildren = filterPengadaanMenu(item.children);

                    // Jika tidak ada children yang tersisa, skip menu ini
                    if (filteredChildren.length === 0) {
                        return null;
                    }

                    return {
                        ...item,
                        children: filteredChildren,
                    };
                }

                // Menu Admin: Hanya untuk Admin
                if (item.title === 'Admin' && !isAdmin) {
                    return null;
                }

                // Menu Report: Hanya untuk Admin dan Operator
                if (item.title === 'Report' && !(isAdmin || isOperator)) {
                    return null;
                }

                return item;
            })
            .filter((item): item is NavItem => item !== null);
    }

    return (
        <>
            <div className="glass-strong sticky top-0 z-50 shadow-lg backdrop-blur-2xl">
                <div className="mx-auto flex h-16 items-center px-4 md:max-w-7xl">
                    {/* Mobile Menu */}
                    <div className="lg:hidden">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="mr-2 h-[34px] w-[34px] text-gray-700 hover:bg-gray-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                                >
                                    <Menu className="h-5 w-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent
                                side="left"
                                className="glass-card flex h-full w-64 flex-col items-stretch justify-between backdrop-blur-2xl"
                            >
                                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                                <SheetHeader className="flex justify-start text-left">
                                    <AppLogoIcon className="h-6 w-6 fill-current text-blue-600" />
                                </SheetHeader>
                                <div className="flex h-full flex-1 flex-col space-y-4 p-4">
                                    <div className="flex h-full flex-col justify-between text-sm">
                                        <div className="flex flex-col space-y-4">
                                            {filteredMainNavItems.map((item, index) => (
                                                <div key={index} className="relative flex items-center">
                                                    {item.children ? (
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button
                                                                    variant="ghost"
                                                                    className={cn(
                                                                        navigationMenuTriggerStyle(),
                                                                        (page.url === item.href ||
                                                                            (item.children &&
                                                                                item.children.some((child) => page.url === child.href))) &&
                                                                            activeItemStyles,
                                                                        'h-9 cursor-pointer px-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
                                                                    )}
                                                                >
                                                                    {item.icon && <Icon iconNode={item.icon} className="mr-2 h-4 w-4" />}
                                                                    {item.title}
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent
                                                                className="min-w-[200px] rounded-2xl border border-gray-200/80 p-2 shadow-[0_22px_60px_rgba(15,23,42,0.28)] ring-0 backdrop-blur-2xl dark:border-zinc-700/70 dark:shadow-[0_26px_70px_rgba(0,0,0,0.52)]"
                                                                align="start"
                                                            >
                                                                {item.children.map((child) => (
                                                                    <DropdownMenuItem key={child.title} asChild>
                                                                        <Link
                                                                            href={child.href}
                                                                            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-blue-600 hover:to-emerald-600 hover:text-white dark:text-zinc-200 dark:hover:from-blue-600 dark:hover:to-emerald-600"
                                                                        >
                                                                            {child.icon && <Icon iconNode={child.icon} className="h-4 w-4" />}
                                                                            {child.title}
                                                                        </Link>
                                                                    </DropdownMenuItem>
                                                                ))}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    ) : (
                                                        <Link
                                                            href={item.href}
                                                            className={cn(
                                                                navigationMenuTriggerStyle(),
                                                                page.url === item.href && activeItemStyles,
                                                                'h-9 cursor-pointer px-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
                                                            )}
                                                        >
                                                            {item.icon && <Icon iconNode={item.icon} className="mr-2 h-4 w-4" />}
                                                            {item.title}
                                                        </Link>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="flex flex-col space-y-4">
                                            {rightNavItems.map((item) => (
                                                <a
                                                    key={item.title}
                                                    href={item.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center space-x-2 font-medium text-gray-700 hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400"
                                                >
                                                    {item.icon && <Icon iconNode={item.icon} className="h-5 w-5" />}
                                                    <span>{item.title}</span>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>

                    <Link href="/dashboard" prefetch className="flex items-center space-x-2">
                        <AppLogo />
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="relative ml-6 hidden h-full items-center space-x-6 overflow-visible lg:flex">
                        {filteredMainNavItems.map((item, index) => (
                            <div key={index} className="relative flex items-center">
                                {item.children ? (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                className={cn(
                                                    navigationMenuTriggerStyle(),
                                                    (page.url === item.href ||
                                                        (item.children && item.children.some((child) => page.url === child.href))) &&
                                                        activeItemStyles,
                                                    'h-9 cursor-pointer px-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
                                                )}
                                            >
                                                {item.icon && <Icon iconNode={item.icon} className="mr-2 h-4 w-4" />}
                                                {item.title}
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            className="min-w-[200px] rounded-2xl border border-gray-200/80 p-2 shadow-[0_22px_60px_rgba(15,23,42,0.28)] ring-0 backdrop-blur-2xl dark:border-zinc-700/70 dark:shadow-[0_26px_70px_rgba(0,0,0,0.52)]"
                                            align="start"
                                        >
                                            {item.children.map((child) => (
                                                <DropdownMenuItem key={child.title} asChild>
                                                    <Link
                                                        href={child.href}
                                                        className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-blue-600 hover:to-emerald-600 hover:text-white dark:text-zinc-200 dark:hover:from-blue-600 dark:hover:to-emerald-600"
                                                    >
                                                        {child.icon && <Icon iconNode={child.icon} className="h-4 w-4" />}
                                                        {child.title}
                                                    </Link>
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                ) : (
                                    <Link
                                        href={item.href}
                                        className={cn(
                                            navigationMenuTriggerStyle(),
                                            page.url === item.href && activeItemStyles,
                                            'h-9 cursor-pointer px-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-blue-900/30 dark:hover:text-blue-400',
                                        )}
                                    >
                                        {item.icon && <Icon iconNode={item.icon} className="mr-2 h-4 w-4" />}
                                        {item.title}
                                    </Link>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="ml-auto flex items-center space-x-2">
                        <div className="relative flex items-center space-x-1">
                            <div className="hidden lg:flex">
                                {rightNavItems.map((item) => (
                                    <TooltipProvider key={item.title} delayDuration={0}>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                <a
                                                    href={item.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="group ml-1 inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gradient-to-r hover:from-blue-600 hover:to-emerald-600 hover:text-white dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:from-blue-600 dark:hover:to-emerald-600"
                                                >
                                                    <span className="sr-only">{item.title}</span>
                                                    {item.icon && <Icon iconNode={item.icon} className="size-5 opacity-80 group-hover:opacity-100" />}
                                                </a>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{item.title}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                ))}
                            </div>
                        </div>

                        {/* Notification Bell */}
                        <NotificationBell unreadCount={liveUnreadCount} />

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    className="user-avatar-trigger size-10 rounded-full border-0 p-1 ring-0 outline-none focus:border-transparent focus:ring-0 focus-visible:border-transparent focus-visible:ring-0 data-[state=open]:border-transparent data-[state=open]:ring-0"
                                >
                                    <Avatar className="user-avatar-circle size-8 overflow-hidden rounded-full border-0 shadow-none">
                                        <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                        <AvatarFallback className="rounded-lg bg-gradient-to-br from-blue-600 to-emerald-600 text-white">
                                            {getInitials(auth.user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent
                                className="w-56 rounded-2xl border border-gray-200/80 shadow-[0_22px_60px_rgba(15,23,42,0.28)] ring-0 backdrop-blur-2xl dark:border-zinc-700/70 dark:shadow-[0_26px_70px_rgba(0,0,0,0.52)]"
                                align="end"
                            >
                                <UserMenuContent user={auth.user} />
                                <DropdownMenuSeparator />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
            {breadcrumbs.length > 1 && (
                <div className="glass sticky top-16 z-40 flex w-full backdrop-blur-xl">
                    <div className="mx-auto flex h-12 w-full items-center justify-start px-4 text-gray-700 dark:text-zinc-200">
                        <Breadcrumbs breadcrumbs={breadcrumbs} />
                    </div>
                </div>
            )}
        </>
    );
}
