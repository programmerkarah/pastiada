import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { CheckCircle, Clock, Eye, FileText } from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Review Usulan Pengadaan', href: '/ppk/usulan' },
];

interface UsulanItem {
    id: number;
    nama_barang: string;
    qty_requested: number;
}

interface Usulan {
    id: number;
    hash_id: string;
    judul: string;
    keterangan?: string;
    status: string;
    created_at: string;
    items: UsulanItem[];
    user: {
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

interface PPKUsulanIndexProps extends PageProps {
    usulan: PaginatedUsulan;
}

export default function PPKUsulanIndex({ usulan }: PPKUsulanIndexProps) {
    const { error, success } = usePage().props as { error?: string; success?: string };

    useEffect(() => {
        if (error) {
            toast.error(error);
        } else if (success) {
            toast.success(success);
        }
    }, [error, success]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Review Usulan Pengadaan - PPK" />

            <div className="space-y-6">
                <PageHeader
                    title="Review Usulan Pengadaan"
                    description="Tinjau dan approve/reject usulan pengadaan dari user"
                    icon={CheckCircle}
                    actions={
                        <Button
                            variant="outline"
                            onClick={() => router.get(route('ppk.usulan.rekap'))}
                            className="cursor-pointer border-white/40 bg-white/70 hover:bg-white dark:border-white/20 dark:bg-zinc-900/50 dark:hover:bg-zinc-900"
                        >
                            <FileText className="mr-2 h-4 w-4" />
                            Lihat Rekap
                        </Button>
                    }
                />

                {usulan.data.length === 0 ? (
                    <PageContainer>
                        <div className="flex flex-col items-center justify-center py-12">
                            <CheckCircle className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Tidak Ada Usulan yang Perlu Direview</h3>
                            <p className="text-center text-muted-foreground">Semua usulan sudah direview atau belum ada usulan baru yang masuk.</p>
                        </div>
                    </PageContainer>
                ) : (
                    <>
                        <PageContainer className="p-0">
                            <div className="overflow-hidden rounded-3xl border border-white/30 bg-white/40 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/30">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[900px] text-sm">
                                        <thead className="glass-strong text-muted-foreground">
                                            <tr className="border-b border-white/30 dark:border-white/10">
                                                <th className="px-4 py-3 text-left font-semibold">Judul</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Pengaju</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold">Jumlah Item</th>
                                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {usulan.data.map((item) => (
                                                <tr
                                                    key={item.id}
                                                    className="border-b border-white/20 align-top transition-colors hover:bg-white/30 dark:border-white/10 dark:hover:bg-white/5"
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
                                                        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                                                            <Clock className="mr-1 h-3 w-3" />
                                                            Menunggu Review
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground">{item.user.name}</td>
                                                    <td className="px-4 py-3 text-muted-foreground">
                                                        {dayjs(item.created_at).format('DD MMM YYYY')}
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground">{item.items.length} item</td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-end">
                                                            <Button
                                                                onClick={() => router.get(route('ppk.usulan.show', item.hash_id))}
                                                                className="cursor-pointer bg-blue-600 text-white hover:bg-blue-700"
                                                                size="sm"
                                                            >
                                                                <Eye className="mr-2 h-4 w-4" />
                                                                Review
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </PageContainer>

                        {usulan.last_page > 1 && (
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Menampilkan {usulan.data.length} dari {usulan.total} usulan
                                </p>
                                <div className="flex gap-2">
                                    {usulan.current_page > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('ppk.usulan.index', { page: usulan.current_page - 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {usulan.current_page < usulan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('ppk.usulan.index', { page: usulan.current_page + 1 }))}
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
        </AppLayout>
    );
}
