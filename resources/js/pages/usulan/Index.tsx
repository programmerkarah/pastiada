import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { CheckCircle, Clock, Edit, Eye, FileText, Plus, Send, Trash2, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Usulan Pengadaan', href: '/usulan-pengadaan' },
];

interface UsulanItem {
    id: number;
    nama_barang: string;
    qty_requested: number;
    unit: string;
    status: string;
}

interface Usulan {
    id: number;
    hash_id: string;
    judul: string;
    keterangan?: string;
    status: string;
    created_at: string;
    reviewed_at?: string;
    items: UsulanItem[];
    reviewer?: {
        name: string;
    };
}

interface PaginatedUsulan {
    data: Usulan[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface IndexProps extends PageProps {
    usulan: PaginatedUsulan;
    canCreate: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    draft: {
        label: 'Draft',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        icon: FileText,
    },
    diajukan: {
        label: 'Diajukan',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        icon: Clock,
    },
    direview: {
        label: 'Direview',
        className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
        icon: Clock,
    },
    disetujui: {
        label: 'Disetujui',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        icon: CheckCircle,
    },
    ditolak: {
        label: 'Ditolak',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        icon: XCircle,
    },
};

export default function UsulanPengadaanIndex({ usulan, canCreate }: IndexProps) {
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
        router.delete(route('usulan.pengadaan.destroy', hashId), {
            onSuccess: () => {
                toast.success('Usulan berhasil dihapus');
                setDeleteDialog(null);
            },
            onError: () => {
                toast.error('Gagal menghapus usulan');
            },
            onFinish: () => {
                setDeleting(false);
            },
        });
    };

    const handleSubmit = (hashId: string) => {
        router.post(
            route('usulan.pengadaan.submit', hashId),
            {},
            {
                onSuccess: () => {
                    toast.success('Usulan berhasil diajukan ke PPK');
                },
                onError: () => {
                    toast.error('Gagal mengajukan usulan');
                },
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Usulan Pengadaan" />

            <div className="glass-card bubble-shadow space-y-6 rounded-2xl border border-white/30 p-4 md:p-6 dark:border-white/10">
                <PageHeader
                    icon={FileText}
                    title="Usulan Pengadaan"
                    description="Kelola usulan pengadaan barang dan jasa Anda"
                    actions={
                        canCreate && (
                            <Button onClick={() => router.get(route('usulan.pengadaan.create'))} className="w-full cursor-pointer md:w-auto">
                                <Plus className="mr-2 h-4 w-4" />
                                Buat Usulan Baru
                            </Button>
                        )
                    }
                />

                {usulan.data.length === 0 ? (
                    <div className="glass bubble-shadow rounded-xl border border-white/20 dark:border-white/10">
                        <div className="flex flex-col items-center justify-center py-14 text-center">
                            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Belum Ada Usulan</h3>
                            <p className="mb-5 max-w-xl text-muted-foreground">
                                {canCreate
                                    ? 'Anda belum membuat usulan pengadaan. Mulai dengan membuat usulan baru.'
                                    : 'Belum ada usulan pengadaan yang tersedia.'}
                            </p>
                            {canCreate && (
                                <Button onClick={() => router.get(route('usulan.pengadaan.create'))} className="cursor-pointer">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Buat Usulan Baru
                                </Button>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="glass bubble-shadow overflow-hidden rounded-xl border border-white/20 dark:border-white/10">
                            <div className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[980px] text-sm">
                                        <thead className="glass-strong">
                                            <tr className="border-b border-white/20 dark:border-white/10">
                                                <th className="px-4 py-3 text-left font-semibold">Judul</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold">Jumlah Item</th>
                                                <th className="px-4 py-3 text-left font-semibold">Reviewer</th>
                                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {usulan.data.map((item) => {
                                                const statusConfig = STATUS_CONFIG[item.status] || STATUS_CONFIG.draft;
                                                const StatusIcon = statusConfig.icon;

                                                return (
                                                    <tr
                                                        key={item.id}
                                                        className="border-b border-white/10 align-top transition-colors hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                                    >
                                                        <td className="px-4 py-3">
                                                            <p className="font-semibold text-foreground">{item.judul}</p>
                                                            {item.keterangan && (
                                                                <p className="mt-1 line-clamp-2 max-w-md text-xs text-muted-foreground">
                                                                    {item.keterangan}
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
                                                                Review: {item.reviewed_at ? dayjs(item.reviewed_at).format('DD MMM YYYY') : '-'}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">{item.items.length} item</td>
                                                        <td className="px-4 py-3 text-muted-foreground">{item.reviewer?.name || '-'}</td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex justify-end gap-2">
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => router.get(route('usulan.pengadaan.show', item.hash_id))}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                </Button>

                                                                {canCreate && item.status === 'draft' && (
                                                                    <>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => router.get(route('usulan.pengadaan.show', item.hash_id))}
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

                        {usulan.last_page > 1 && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Menampilkan {usulan.data.length} dari {usulan.total} usulan
                                </p>
                                <div className="flex gap-2">
                                    {usulan.current_page > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('usulan.pengadaan.index', { page: usulan.current_page - 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {usulan.current_page < usulan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('usulan.pengadaan.index', { page: usulan.current_page + 1 }))}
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

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialog !== null} onOpenChange={() => setDeleteDialog(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Usulan?</DialogTitle>
                        <DialogDescription>Apakah Anda yakin ingin menghapus usulan ini? Tindakan ini tidak dapat dibatalkan.</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialog(null)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={() => deleteDialog && handleDelete(deleteDialog)} disabled={deleting}>
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
