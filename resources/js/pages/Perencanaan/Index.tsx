import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { Ban, CheckCircle, Clock, Edit, Eye, FileText, Plus, Send, Trash2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Perencanaan Pengadaan', href: '/perencanaan-pengadaan' },
];

interface PerencanaanItem {
    id: number;
    nama_barang: string;
    qty: number;
    unit: string;
    estimated_price: number;
}

interface Perencanaan {
    id: number;
    hash_id: string;
    judul: string;
    deskripsi?: string;
    status: string;
    created_at: string;
    approved_at?: string;
    total_estimated_value: number;
    items: PerencanaanItem[];
    creator?: {
        name: string;
    };
    approver?: {
        name: string;
    };
}

interface PaginatedPerencanaan {
    data: Perencanaan[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface IndexProps extends PageProps {
    perencanaan: PaginatedPerencanaan;
    canCreate: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    draft: {
        label: 'Draft',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        icon: FileText,
    },
    submitted: {
        label: 'Menunggu PPK',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        icon: Clock,
    },
    approved: {
        label: 'Disetujui PPK',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        icon: CheckCircle,
    },
    rejected: {
        label: 'Ditolak PPK',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        icon: XCircle,
    },
    cancelled: {
        label: 'Dibatalkan',
        className: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
        icon: Ban,
    },
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function PerencanaanIndex({ perencanaan, canCreate }: IndexProps) {
    const { error, success } = usePage().props as { error?: string; success?: string };
    const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (error) {
            toast.error(error);
        } else if (success) {
            toast.success(success);
        }
    }, [error, success]);

    const handleDelete = (hashId: string) => {
        setDeleting(true);
        router.delete(route('perencanaan.pengadaan.destroy', hashId), {
            onSuccess: () => {
                toast.success('Perencanaan berhasil dihapus');
                setDeleteDialog(null);
            },
            onError: () => {
                toast.error('Gagal menghapus perencanaan');
            },
            onFinish: () => {
                setDeleting(false);
            },
        });
    };

    const handleSubmit = (hashId: string) => {
        router.post(
            route('perencanaan.pengadaan.submit', hashId),
            {},
            {
                onSuccess: () => toast.success('Perencanaan berhasil diajukan ke PPK'),
                onError: () => toast.error('Gagal mengajukan perencanaan'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Perencanaan Pengadaan" />

            <div className="glass-card bubble-shadow space-y-6 rounded-2xl border border-white/30 p-4 md:p-6 dark:border-white/10">
                <PageHeader
                    icon={FileText}
                    title="Perencanaan Pengadaan"
                    description="Kelola perencanaan pengadaan barang dan jasa"
                    actions={
                        canCreate && (
                            <Button onClick={() => router.get(route('perencanaan.pengadaan.create'))} className="w-full cursor-pointer md:w-auto">
                                <Plus className="mr-2 h-4 w-4" />
                                Buat Perencanaan Baru
                            </Button>
                        )
                    }
                />

                {perencanaan.data.length === 0 ? (
                    <div className="glass bubble-shadow rounded-xl border border-white/20 dark:border-white/10">
                        <div className="flex flex-col items-center justify-center py-14 text-center">
                            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Belum Ada Perencanaan</h3>
                            <p className="mb-5 max-w-xl text-muted-foreground">
                                {canCreate
                                    ? 'Anda belum membuat perencanaan pengadaan. Mulai dengan membuat perencanaan baru.'
                                    : 'Belum ada perencanaan pengadaan yang tersedia.'}
                            </p>
                            {canCreate && (
                                <Button onClick={() => router.get(route('perencanaan.pengadaan.create'))} className="cursor-pointer">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Buat Perencanaan Baru
                                </Button>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="glass bubble-shadow overflow-hidden rounded-xl border border-white/20 dark:border-white/10">
                            <div className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1050px] text-sm">
                                        <thead className="glass-strong">
                                            <tr className="border-b border-white/20 dark:border-white/10">
                                                <th className="px-4 py-3 text-left font-semibold">Judul</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold">Item</th>
                                                <th className="px-4 py-3 text-left font-semibold">Total Estimasi</th>
                                                <th className="px-4 py-3 text-left font-semibold">Reviewer</th>
                                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {perencanaan.data.map((item) => {
                                                const statusConfig = STATUS_CONFIG[item.status] || STATUS_CONFIG.draft;
                                                const StatusIcon = statusConfig.icon;

                                                return (
                                                    <tr
                                                        key={item.id}
                                                        className="border-b border-white/10 align-top transition-colors hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <p className="font-semibold text-foreground">{item.judul}</p>
                                                            {item.deskripsi && (
                                                                <p className="mt-1 line-clamp-2 max-w-md text-xs text-muted-foreground">
                                                                    {item.deskripsi}
                                                                </p>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <Badge className={statusConfig.className}>
                                                                <StatusIcon className="mr-1 h-3 w-3" />
                                                                {statusConfig.label}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            <p>{dayjs(item.created_at).format('DD MMM YYYY')}</p>
                                                            <p className="text-xs">
                                                                Review: {item.approved_at ? dayjs(item.approved_at).format('DD MMM YYYY HH:mm') : '-'}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">{item.items.length} item</td>
                                                        <td className="px-4 py-3 font-medium">{formatCurrency(item.total_estimated_value)}</td>
                                                        <td className="px-4 py-3 text-muted-foreground">{item.approver?.name || '-'}</td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex justify-end gap-2">
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => router.get(route('perencanaan.pengadaan.show', item.hash_id))}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>

                                                                {canCreate && item.status === 'draft' && (
                                                                    <>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() =>
                                                                                router.get(route('perencanaan.pengadaan.show', item.hash_id))
                                                                            }
                                                                            className="cursor-pointer"
                                                                        >
                                                                            <Edit className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="default"
                                                                            onClick={() => handleSubmit(item.hash_id)}
                                                                            className="cursor-pointer"
                                                                        >
                                                                            <Send className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="destructive"
                                                                            onClick={() => setDeleteDialog(item.hash_id)}
                                                                            className="cursor-pointer"
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </Button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {perencanaan.last_page > 1 && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Menampilkan {perencanaan.data.length} dari {perencanaan.total} perencanaan
                                </p>
                                <div className="flex gap-2">
                                    {perencanaan.current_page > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('perencanaan.pengadaan.index', { page: perencanaan.current_page - 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {perencanaan.current_page < perencanaan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('perencanaan.pengadaan.index', { page: perencanaan.current_page + 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Selanjutnya
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <Dialog open={deleteDialog !== null} onOpenChange={() => setDeleteDialog(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Perencanaan?</DialogTitle>
                        <DialogDescription>
                            Perencanaan yang dihapus tidak dapat dikembalikan. Apakah Anda yakin ingin menghapus perencanaan ini?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialog(null)} disabled={deleting} className="cursor-pointer">
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => deleteDialog && handleDelete(deleteDialog)}
                            disabled={deleting}
                            className="cursor-pointer"
                        >
                            {deleting ? 'Menghapus...' : 'Hapus'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
