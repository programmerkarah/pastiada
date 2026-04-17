import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import DatePicker from '@/components/ui/date-picker'; // pastikan mendukung range
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import type { PageProps } from '@/types';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import {
    AlertTriangle,
    CalendarDays,
    CheckCircle,
    ChevronLeft,
    ChevronRight,
    Clock,
    FileText,
    ListFilter,
    Plus,
    Search,
    Trash2,
    User,
    X,
} from 'lucide-react';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

import AppLayout from '@/layouts/app-layout';
import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

const glassDropdownPanelClassName = 'z-[100] w-[var(--radix-dropdown-menu-trigger-width)] min-w-[18rem]';

// Tambahkan kolom Dibuat oleh
const TABLE_COLUMNS = [
    { key: 'no', label: 'No' },
    { key: 'nomor_surat', label: 'Nomor Surat' },
    { key: 'status', label: 'Status Permintaan' },
    { key: 'dibuat_oleh', label: 'Dibuat oleh' }, // Kolom baru
    { key: 'aksi', label: 'Aksi' },
];

// Konfigurasi status dan aksi dinamis
const STATUS_CONFIG = {
    Ditolak: {
        label: 'Ditolak',
        className: 'text-red-600 dark:text-red-400',
        actions: [
            {
                type: 'button',
                label: 'Perbaiki Form Permintaan',
                className:
                    'bubble-shadow rounded-xl bg-gradient-to-br from-teal-300 to-sky-300 text-white px-4 py-2 font-semibold shadow transition hover:shadow-lg',
                show: (user: any, item: any) => user?.role === 'User' && user?.id === item.user_id,
                onClick: (item: any) => {
                    const encryptedId = btoa(JSON.stringify({ id: item.id }));
                    router.get(route('permintaan.edit', encryptedId));
                },
            },
            {
                type: 'button',
                label: 'Hapus Form Permintaan',
                className:
                    'bubble-shadow rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white px-4 py-2 font-semibold shadow transition hover:shadow-lg',
                show: (user: any, item: any) => (user?.role === 'User' && user?.id === item.user_id) || user?.role === 'Admin',
                onClick: (item: any, { handleHideFromView }: any) => {
                    const payload = btoa(JSON.stringify({ id: item.id }));
                    if (handleHideFromView) {
                        handleHideFromView(payload);
                    }
                },
            },
        ],
    },
    Approved: {
        label: 'Disetujui',
        className: 'text-emerald-800 dark:text-emerald-400',
        actions: [
            {
                type: 'link',
                label: 'Print From Permintaan',
                href: (id: number) => {
                    // Enkripsi id sebelum dikirim ke controller
                    const encryptedId = btoa(JSON.stringify({ id }));
                    return route('permintaan.print', { id: encryptedId, format: 'pdf' });
                },
                className:
                    'bubble-shadow bg-gradient-to-br from-amber-500 to-yellow-500 px-4 py-2 text-white rounded-xl font-semibold shadow transition hover:shadow-lg inline-block',
                download: true,
            },
        ],
    },
    Submit: {
        label: 'Menunggu Persetujuan',
        className: 'text-yellow-600 dark:text-yellow-400',
        actions: [
            {
                type: 'button',
                label: 'Approve',
                className:
                    'bubble-shadow bg-gradient-to-br from-emerald-500 to-green-500 text-white px-4 py-2 rounded-xl font-semibold shadow-lg transition hover:shadow-xl',
                show: (user: any, _item: any) => user?.role === 'Operator',
                onClick: (item: any, { handleApprove }: any) => handleApprove(item.id),
            },
            {
                type: 'button',
                label: 'Tolak',
                className:
                    'bubble-shadow bg-gradient-to-br from-red-500 to-red-600 text-white px-4 py-2 rounded-xl font-semibold shadow transition hover:shadow-lg',
                show: (user: any, _item: any) => user?.role === 'Operator',
                onClick: (item: any, { handleTolak }: any) => handleTolak(item.id),
            },
        ],
    },
    Draft: {
        label: 'Draft',
        className: 'text-red-400 dark:text-red-400',
        actions: [
            {
                type: 'button',
                label: 'Edit',
                className:
                    'bubble-shadow rounded-xl bg-gradient-to-br from-amber-500 to-yellow-500 text-white px-4 py-2 font-semibold shadow transition hover:shadow-lg',
                show: (user: any, item: any) => user?.role === 'User' && user?.id === item.user_id,
                onClick: (item: any) => {
                    // Enkripsi data id sebelum dikirim ke controller
                    const encryptedId = btoa(JSON.stringify({ id: item.id }));
                    router.get(route('permintaan.edit', encryptedId));
                },
            },
            {
                type: 'button',
                label: 'Batalkan',
                className:
                    'bubble-shadow rounded-xl bg-gradient-to-br from-red-500 to-red-600 text-white px-4 py-2 font-semibold shadow transition hover:shadow-lg',
                show: (user: any, item: any) => (user?.role === 'User' && user?.id === item.user_id) || user?.role === 'Admin',
                onClick: (item: any, { handleDelete }: any) => {
                    // Enkripsi data id sebelum dikirim ke controller
                    const payload = btoa(JSON.stringify({ id: item.id }));
                    if (handleDelete) {
                        handleDelete(payload);
                    }
                },
            },
        ],
    },
};

interface DaftarFormPermintaanProps extends PageProps {
    request?: any;
}

export default function DaftarFormPermintaan({ request }: DaftarFormPermintaanProps) {
    // Fungsi enkripsi sederhana (base64)
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }

    function decrypt(obj: any) {
        return JSON.parse(atob(obj));
    }
    const permintaan = decrypt(request);

    const user = usePage<PageProps>().props.auth?.user;
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    // State untuk dialog tolak
    const [openTolakDialog, setOpenTolakDialog] = useState(false);
    const [selectedTolakId, setSelectedTolakId] = useState<number | null>(null);
    const [alasanTolak, setAlasanTolak] = useState('');
    // Handler tombol Tolak
    const handleTolak = (id: number) => {
        setSelectedTolakId(id);
        setOpenTolakDialog(true);
    };

    const confirmTolak = () => {
        if (selectedTolakId && alasanTolak.trim()) {
            router.post(
                route('permintaan.tolak', selectedTolakId),
                {
                    alasan: alasanTolak,
                },
                {
                    onSuccess: () => {
                        toast.success('Permintaan berhasil ditolak', { duration: 800 });
                        setOpenTolakDialog(false);
                        setSelectedTolakId(null);
                        setAlasanTolak('');
                    },
                    onError: (errors) => {
                        toast.error(errors.error || 'Gagal menolak permintaan', { duration: 5000 });
                    },
                },
            );
        }
    };
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [openHideDialog, setOpenHideDialog] = useState(false);
    const [hideId, setHideId] = useState<string | null>(null);

    const [_openPdfPreview, _setOpenPdfPreview] = useState(false);
    const [_pdfUrl, _setPdfUrl] = useState<string | null>(null);

    // Filter state
    const [searchNomorSurat, setSearchNomorSurat] = useState('');
    const [searchStatus, setSearchStatus] = useState('');
    const [searchDibuatOleh, setSearchDibuatOleh] = useState('');
    const [searchTanggalRange, setSearchTanggalRange] = useState<[Date | null, Date | null]>([null, null]);

    // Pagination state
    const [page, setPage] = useState(1);
    const rowsPerPage = 10;

    // Filter permintaan
    const filteredPermintaan = useMemo(() => {
        return permintaan.filter((item: any) => {
            const nomorSuratMatch = item.nomor_surat.toLowerCase().includes(searchNomorSurat.toLowerCase());
            const statusMatch = searchStatus ? item.status === searchStatus : true;
            const dibuatOlehMatch = searchDibuatOleh ? item.user?.name === searchDibuatOleh : true;
            const [start, end] = searchTanggalRange;
            const tanggalRangeMatch =
                start && end
                    ? dayjs(item.created_at).isSameOrAfter(dayjs(start), 'day') && dayjs(item.created_at).isSameOrBefore(dayjs(end), 'day')
                    : true;
            return nomorSuratMatch && statusMatch && dibuatOlehMatch && tanggalRangeMatch;
        });
    }, [permintaan, searchNomorSurat, searchStatus, searchDibuatOleh, searchTanggalRange]);

    const totalPages = Math.ceil(filteredPermintaan.length / rowsPerPage);

    // Data permintaan yang ditampilkan pada halaman aktif
    const paginatedPermintaan = useMemo(() => {
        const start = (page - 1) * rowsPerPage;
        return filteredPermintaan.slice(start, start + rowsPerPage);
    }, [filteredPermintaan, page]);

    const breadcrumbs = [
        { title: 'Persediaan', href: '/stok-barang' },
        { title: 'Daftar Permintaan', href: '/permintaan' },
    ];

    const handleApprove = (id: number) => {
        setSelectedId(id);
        setOpenDialog(true);
    };

    const confirmApprove = () => {
        if (selectedId) {
            const payload = { id: selectedId };
            router.post(route('permintaan.approve', encrypt(selectedId)), { data: encrypt(payload) });
            setOpenDialog(false);
            setSelectedId(null);
        }
    };

    const handleDelete = (id: number) => {
        setDeleteId(id);
        setOpenDeleteDialog(true);
    };

    const handleHideFromView = (id: string) => {
        setHideId(id);
        setOpenHideDialog(true);
    };

    const confirmDelete = () => {
        if (deleteId) {
            const payload = { id: deleteId };
            router.delete(route('permintaan.destroy', deleteId), {
                data: encrypt(payload) as any,
                onSuccess: () => {
                    toast.success('Permintaan berhasil dibatalkan', { duration: 800 });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal membatalkan permintaan', { duration: 5000 });
                },
            });
            setOpenDeleteDialog(false);
            setDeleteId(null);
        }
        // Contoh penggunaan enkripsi pada GET request dengan query params
        // router.get(route('permintaan.someGet'), { params: encrypt({ ...queryData }) });
        // Jika ada GET request yang mengirim data, pastikan gunakan encrypt pada params/body
    };

    const confirmHideFromView = () => {
        if (hideId) {
            router.post(
                route('permintaan.hide', hideId),
                {},
                {
                    onSuccess: () => {
                        toast.success('Permintaan berhasil dihapus dari tampilan', { duration: 800 });
                    },
                    onError: (errors) => {
                        toast.error(errors.error || 'Gagal menghapus permintaan dari tampilan', { duration: 5000 });
                    },
                },
            );
            setOpenHideDialog(false);
            setHideId(null);
        }
    };

    const { error, success } = usePage().props as { error?: string; success?: string };

    useEffect(() => {
        if (error) {
            toast.error(error, { duration: 800 });
        } else if (success) {
            toast.success(success, { duration: 800 });
        }
    }, [error, success]);

    // Render cell dinamis
    const renderCell = (col: any, item: any, idx: number) => {
        switch (col.key) {
            case 'no':
                return <td className="rounded-l-xl px-4 py-3 text-center">{idx + 1}</td>;
            case 'nomor_surat':
                return <td className="px-4 py-3">{item.nomor_surat}</td>;
            case 'status': {
                const statusConf = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.Draft;
                return <td className={`px-4 py-3 font-semibold ${statusConf.className}`}>{statusConf.label}</td>;
            }
            case 'dibuat_oleh':
                // Ambil nama lengkap dari relasi user
                return <td className="px-4 py-3">{item.user?.name || '-'}</td>;
            case 'aksi': {
                const statusConfig = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.Draft;
                return (
                    <td className="space-x-2 rounded-r-xl px-4 py-3">
                        <Button
                            className="bubble-shadow cursor-pointer rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 px-4 py-2 font-semibold text-white shadow-lg transition hover:shadow-xl"
                            onClick={() => {
                                // Enkripsi id sebelum dikirim ke controller
                                const encryptedId = btoa(JSON.stringify({ id: item.id }));
                                router.get(route('permintaan.show', encryptedId));
                            }}
                        >
                            Lihat
                        </Button>
                        {statusConfig.actions &&
                            statusConfig.actions.map((action: any) => {
                                if (action.type === 'button' && (!action.show || action.show(user, item))) {
                                    // Tambahkan handleTolak ke parameter
                                    return (
                                        <Button
                                            key={action.label}
                                            className={`${action.className} cursor-pointer`}
                                            onClick={() => action.onClick(item, { handleApprove, handleDelete, handleTolak, handleHideFromView })}
                                        >
                                            {action.label}
                                        </Button>
                                    );
                                }
                                if (action.type === 'link') {
                                    return (
                                        <Button
                                            key={action.label}
                                            className={`${action.className} cursor-pointer`}
                                            onClick={() => {
                                                const encryptedId = btoa(JSON.stringify({ id: item.id }));
                                                const url = route('permintaan.print', { id: encryptedId, format: 'pdf' });
                                                window.open(url, '_blank');
                                            }}
                                        >
                                            {action.label}
                                        </Button>
                                    );
                                }
                                return null;
                            })}
                    </td>
                );
            }
            default:
                return null;
        }
    };

    // Tambahkan daftar user dengan role 'User' untuk filter
    const userList = useMemo(() => {
        // Ambil user unik dari permintaan yang memiliki role 'User'
        const users = permintaan
            .map((item: any) => item.user)
            .filter((u: any) => u && Array.isArray(u.roles) && u.roles.some((r: any) => r.name === 'User'));
        // Hilangkan duplikat berdasarkan id
        const uniqueUsers = Array.from(new Map(users.map((u: any) => [u.id, u])).values());
        return uniqueUsers;
    }, [permintaan]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Daftar Form Permintaan" />
            <div className="min-h-screen p-6">
                <div className="space-y-6">
                    <PageHeader
                        icon={FileText}
                        title="Daftar Form Permintaan"
                        description="Kelola form permintaan barang persediaan"
                        actions={
                            user?.role === 'User' && (
                                <Button
                                    className="glass bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl border border-white/30 bg-gradient-to-br from-blue-500 to-emerald-500 px-6 py-3 font-semibold text-gray-700 backdrop-blur-xl transition-all hover:shadow-lg dark:border-white/10 dark:text-white"
                                    onClick={() => router.get('/permintaan/create')}
                                >
                                    <Plus className="h-5 w-5" />
                                    Buat Form Permintaan
                                </Button>
                            )
                        }
                    />
                    {/* Filter Form */}
                    <PageContainer className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-4">
                            <div className="w-full">
                                <label className="mb-2 block flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    <Search className="h-4 w-4" />
                                    Cari Nomor Surat
                                </label>
                                <Input
                                    type="text"
                                    placeholder="Cari Nomor Surat..."
                                    value={searchNomorSurat}
                                    onChange={(e) => {
                                        setSearchNomorSurat(e.target.value);
                                        setPage(1);
                                    }}
                                    className="glass !h-11 w-full rounded-xl border border-white/30 px-4 py-2 text-gray-900 backdrop-blur-xl transition-all dark:border-white/10 dark:text-zinc-100"
                                />
                            </div>
                            <div className="w-full">
                                <label className="mb-2 block flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    <ListFilter className="h-4 w-4" />
                                    Status
                                </label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger className="glass flex h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-4 text-left font-semibold text-gray-900 backdrop-blur-xl transition-all hover:shadow-md dark:border-white/10 dark:text-zinc-100">
                                        {searchStatus ? (
                                            {
                                                Approved: (
                                                    <>
                                                        <CheckCircle className="inline h-4 w-4" /> Disetujui
                                                    </>
                                                ),
                                                Submit: (
                                                    <>
                                                        <Clock className="inline h-4 w-4" /> Menunggu Persetujuan
                                                    </>
                                                ),
                                                Draft: (
                                                    <>
                                                        <FileText className="inline h-4 w-4" /> Draft
                                                    </>
                                                ),

                                                Ditolak: (
                                                    <>
                                                        <X className="inline h-4 w-4" /> Ditolak
                                                    </>
                                                ),
                                            }[searchStatus]
                                        ) : (
                                            <>
                                                <FileText className="inline h-4 w-4" /> Semua Status
                                            </>
                                        )}
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className={glassDropdownPanelClassName}>
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchStatus('');
                                                setPage(1);
                                            }}
                                        >
                                            Semua Status
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchStatus('Approved');
                                                setPage(1);
                                            }}
                                        >
                                            Disetujui
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchStatus('Submit');
                                                setPage(1);
                                            }}
                                        >
                                            Menunggu Persetujuan
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchStatus('Draft');
                                                setPage(1);
                                            }}
                                        >
                                            Draft
                                        </DropdownMenuItem>

                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchStatus('Ditolak');
                                                setPage(1);
                                            }}
                                        >
                                            Ditolak
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                            <div className="w-full">
                                <label className="mb-2 block flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    <User className="h-4 w-4" />
                                    Dibuat oleh
                                </label>
                                <DropdownMenu>
                                    <DropdownMenuTrigger className="glass flex h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-4 text-left font-semibold text-gray-900 backdrop-blur-xl transition-all hover:shadow-md dark:border-white/10 dark:text-zinc-100">
                                        {searchDibuatOleh ? (
                                            <>
                                                <User className="inline h-4 w-4" /> {searchDibuatOleh}
                                            </>
                                        ) : (
                                            <>
                                                <User className="inline h-4 w-4" /> Semua User
                                            </>
                                        )}
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className={`${glassDropdownPanelClassName} max-h-80 overflow-y-auto`}>
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSearchDibuatOleh('');
                                                setPage(1);
                                            }}
                                        >
                                            Semua User
                                        </DropdownMenuItem>
                                        {userList.map((u: any) => (
                                            <DropdownMenuItem
                                                key={u.id}
                                                onClick={() => {
                                                    setSearchDibuatOleh(u.name);
                                                    setPage(1);
                                                }}
                                            >
                                                {u.name}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                            <div className="w-full">
                                <label className="mb-2 block flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    <CalendarDays className="h-4 w-4" />
                                    Tanggal Dibuat
                                </label>
                                <DatePicker
                                    mode="range"
                                    value={searchTanggalRange.map((d) => (d ? dayjs(d).format('YYYY-MM-DD') : '')) as [string, string]}
                                    onChange={(val) => {
                                        if (Array.isArray(val)) {
                                            setSearchTanggalRange([val[0] ? new Date(val[0]) : null, val[1] ? new Date(val[1]) : null]);
                                            setPage(1);
                                        }
                                    }}
                                    label={undefined}
                                    inputClassName="glass w-full h-11 rounded-xl border border-white/30 dark:border-white/10 backdrop-blur-xl px-4 py-2 text-gray-900 dark:text-zinc-100 transition-all"
                                />
                            </div>
                        </div>
                    </PageContainer>
                    <PageContainer>
                        <div className="overflow-x-auto rounded-2xl">
                            <table className="min-w-full">
                                <thead>
                                    <tr className="glass-strong border-b border-white/20 backdrop-blur-xl dark:border-white/10">
                                        {TABLE_COLUMNS.map((col) => (
                                            <th key={col.key} className="px-4 py-3 text-left text-sm font-bold text-gray-900 dark:text-white">
                                                {col.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedPermintaan.map((item: any, idx: number) => (
                                        <tr
                                            key={item.id}
                                            className="border-b border-white/10 transition-all duration-200 hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                        >
                                            {TABLE_COLUMNS.map((col) => renderCell(col, item, idx + (page - 1) * rowsPerPage))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {/* Pagination */}
                        {permintaan.length > rowsPerPage && (
                            <div className="mt-4 flex items-center justify-end gap-2">
                                <Button
                                    type="button"
                                    className="glass dark-bg-gray-800 cursor-pointer px-3 py-1"
                                    disabled={page === 1}
                                    onClick={() => setPage(page - 1)}
                                >
                                    <ChevronLeft className="h-4 w-4 dark:text-gray-100" />
                                </Button>
                                <span className="px-2 font-medium text-gray-900 dark:text-gray-100">
                                    Halaman {page} dari {totalPages}
                                </span>
                                <Button
                                    type="button"
                                    className="glass dark-bg-gray-800 cursor-pointer px-3 py-1"
                                    disabled={page === totalPages}
                                    onClick={() => setPage(page + 1)}
                                >
                                    <ChevronRight className="h-4 w-4 dark:text-gray-100" />
                                </Button>
                            </div>
                        )}
                    </PageContainer>
                </div>
            </div>
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogContent className="glass-card bubble-shadow max-h-[90vh] max-w-md overflow-y-auto rounded-3xl border border-white/20 backdrop-blur-xl dark:border-white/10">
                    <DialogHeader className="border-b border-white/10 pb-4">
                        <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                            <div className="bubble-shadow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-500">
                                <CheckCircle className="h-5 w-5 text-white" />
                            </div>
                            Konfirmasi Persetujuan
                        </DialogTitle>
                    </DialogHeader>
                    <div className="pt-2 text-center font-medium text-gray-700 dark:text-gray-300">
                        Apakah Anda yakin ingin menyetujui permintaan ini?
                    </div>
                    <DialogFooter className="flex justify-end gap-3 border-t border-white/10 pt-4">
                        <Button
                            className="glass bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-6 py-2.5 font-semibold backdrop-blur-xl transition-all duration-200 dark:border-white/10"
                            variant="outline"
                            onClick={() => setOpenDialog(false)}
                        >
                            <X className="h-4 w-4" />
                            Batal
                        </Button>
                        <Button
                            className="bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:shadow-lg"
                            onClick={confirmApprove}
                        >
                            <CheckCircle className="h-4 w-4" />
                            Setujui
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
                <DialogContent className="glass-card bubble-shadow max-h-[90vh] max-w-md overflow-y-auto rounded-3xl border border-white/20 backdrop-blur-xl dark:border-white/10">
                    <DialogHeader className="border-b border-white/10 pb-4">
                        <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                            <div className="bubble-shadow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500">
                                <AlertTriangle className="h-5 w-5 text-white" />
                            </div>
                            Konfirmasi Pembatalan
                        </DialogTitle>
                    </DialogHeader>
                    <div className="pt-2 text-center font-medium text-gray-700 dark:text-gray-300">
                        Apakah Anda yakin ingin membatalkan permintaan ini?
                    </div>
                    <DialogFooter className="flex justify-end gap-3 border-t border-white/10 pt-4">
                        <Button
                            className="glass bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-6 py-2.5 font-semibold backdrop-blur-xl transition-all duration-200 dark:border-white/10"
                            variant="outline"
                            onClick={() => setOpenDeleteDialog(false)}
                        >
                            <X className="h-4 w-4" />
                            Batal
                        </Button>
                        <Button
                            className="bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-red-500 to-red-600 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:shadow-lg"
                            onClick={confirmDelete}
                        >
                            <Trash2 className="h-4 w-4" />
                            Batalkan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={openHideDialog} onOpenChange={setOpenHideDialog}>
                <DialogContent className="glass-card bubble-shadow max-h-[90vh] max-w-md overflow-y-auto rounded-3xl border border-white/20 backdrop-blur-xl dark:border-white/10">
                    <DialogHeader className="border-b border-white/10 pb-4">
                        <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                            <div className="bubble-shadow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500">
                                <AlertTriangle className="h-5 w-5 text-white" />
                            </div>
                            Konfirmasi Hapus Tampilan
                        </DialogTitle>
                    </DialogHeader>
                    <div className="pt-2 text-center font-medium text-gray-700 dark:text-gray-300">
                        Form yang dihapus dari tampilan tidak akan muncul lagi di daftar Anda, tetapi data tetap tersimpan di database.
                    </div>
                    <DialogFooter className="flex justify-end gap-3 border-t border-white/10 pt-4">
                        <Button
                            className="glass bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-6 py-2.5 font-semibold backdrop-blur-xl transition-all duration-200 dark:border-white/10"
                            variant="outline"
                            onClick={() => setOpenHideDialog(false)}
                        >
                            <X className="h-4 w-4" />
                            Batal
                        </Button>
                        <Button
                            className="bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-red-500 to-red-600 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:shadow-lg"
                            onClick={confirmHideFromView}
                        >
                            <Trash2 className="h-4 w-4" />
                            Hapus dari Tampilan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Tolak Permintaan */}
            <Dialog open={openTolakDialog} onOpenChange={setOpenTolakDialog}>
                <DialogContent className="glass-card bubble-shadow max-h-[90vh] max-w-md overflow-y-auto rounded-3xl border border-white/20 backdrop-blur-xl dark:border-white/10">
                    <DialogHeader className="border-b border-white/10 pb-4">
                        <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
                            <div className="bubble-shadow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-500">
                                <X className="h-5 w-5 text-white" />
                            </div>
                            Alasan Penolakan
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-2">
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Jelaskan alasan penolakan permintaan ini:</p>
                        <Input
                            type="text"
                            placeholder="Masukkan alasan penolakan..."
                            value={alasanTolak}
                            onChange={(e) => setAlasanTolak(e.target.value)}
                            className="glass rounded-xl border border-white/30 px-4 py-3 font-medium backdrop-blur-xl transition-all duration-200 dark:border-white/10"
                        />
                    </div>
                    <DialogFooter className="flex justify-end gap-3 border-t border-white/10 pt-4">
                        <Button
                            type="button"
                            className="glass bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl border border-white/30 px-6 py-2.5 font-semibold backdrop-blur-xl transition-all duration-200 dark:border-white/10"
                            variant="outline"
                            onClick={() => setOpenTolakDialog(false)}
                        >
                            <X className="h-4 w-4" />
                            Batal
                        </Button>
                        <Button
                            type="button"
                            className="bubble-shadow flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-br from-red-500 to-red-600 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:shadow-lg"
                            onClick={confirmTolak}
                            disabled={!alasanTolak.trim()}
                        >
                            <Trash2 className="h-4 w-4" />
                            Tolak Permintaan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
