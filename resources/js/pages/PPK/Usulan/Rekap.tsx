import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, CheckCircle, Eye, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Review Usulan', href: '/ppk/usulan' },
    { title: 'Rekap', href: '/ppk/usulan/rekap/all' },
];

interface UsulanItem {
    id: number;
    nama_barang: string;
    qty_requested: number;
    qty_approved?: number;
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
    catatan_reviewer?: string;
    items: UsulanItem[];
    user: {
        name: string;
    };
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

interface RekapProps extends PageProps {
    usulan: PaginatedUsulan;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    direview: {
        label: 'Direview',
        className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
        icon: CheckCircle,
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

export default function PPKUsulanRekap({ usulan }: RekapProps) {
    const { error, success } = usePage().props as { error?: string; success?: string };
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');

    useEffect(() => {
        if (error) {
            toast.error(error);
        } else if (success) {
            toast.success(success);
        }
    }, [error, success]);

    const handleSearch = () => {
        router.get(route('ppk.usulan.rekap'), { search, status: statusFilter !== 'all' ? statusFilter : undefined }, { preserveState: true });
    };

    const getItemsSummary = (items: UsulanItem[]) => {
        const approved = items.filter((i) => i.status === 'approved').length;
        const rejected = items.filter((i) => i.status === 'rejected').length;
        const partial = items.filter((i) => i.status === 'partial').length;
        return { approved, rejected, partial, total: items.length };
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Rekap Review Usulan - PPK" />

            <div className="space-y-6">
                <PageHeader
                    title="Rekap Review Usulan"
                    description="Riwayat review usulan pengadaan yang telah direview"
                    icon={CheckCircle}
                    actions={
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('ppk.usulan.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    }
                />

                <PageContainer>
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex flex-1 items-center gap-2">
                            <Input
                                placeholder="Cari judul atau pengaju..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                className="max-w-xs border border-white/40 bg-white/70 dark:border-white/20 dark:bg-zinc-900/50"
                            />
                            <Button variant="outline" size="icon" onClick={handleSearch} className="cursor-pointer">
                                <Search className="h-4 w-4" />
                            </Button>
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-40 border border-white/40 bg-white/70 dark:border-white/20 dark:bg-zinc-900/50">
                                <SelectValue placeholder="Filter Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="direview">Direview</SelectItem>
                                <SelectItem value="disetujui">Disetujui</SelectItem>
                                <SelectItem value="ditolak">Ditolak</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </PageContainer>

                {usulan.data.length === 0 ? (
                    <PageContainer>
                        <div className="flex flex-col items-center justify-center py-12">
                            <CheckCircle className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Belum Ada Rekap</h3>
                            <p className="text-center text-muted-foreground">Belum ada usulan yang telah direview.</p>
                        </div>
                    </PageContainer>
                ) : (
                    <>
                        <PageContainer className="p-0">
                            <div className="overflow-hidden rounded-3xl border border-white/30 bg-white/40 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/30">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1240px] text-sm">
                                        <thead className="glass-strong text-muted-foreground">
                                            <tr className="border-b border-white/30 dark:border-white/10">
                                                <th className="px-4 py-3 text-left font-semibold">Judul</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Pengaju</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold">Ringkasan Item</th>
                                                <th className="px-4 py-3 text-left font-semibold">Catatan</th>
                                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {usulan.data.map((item) => {
                                                const statusConfig = STATUS_CONFIG[item.status] || STATUS_CONFIG.direview;
                                                const StatusIcon = statusConfig.icon;
                                                const summary = getItemsSummary(item.items);

                                                return (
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
                                                            <Badge className={statusConfig.className}>
                                                                <StatusIcon className="mr-1 h-3 w-3" />
                                                                {statusConfig.label}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            <p>{item.user.name}</p>
                                                            <p className="text-xs">Reviewer: {item.reviewer?.name || '-'}</p>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            <p>Ajukan: {dayjs(item.created_at).format('DD MMM YYYY')}</p>
                                                            <p className="text-xs">
                                                                Review: {item.reviewed_at ? dayjs(item.reviewed_at).format('DD MMM YYYY HH:mm') : '-'}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex flex-wrap gap-2">
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-green-500 text-green-600 dark:text-green-300"
                                                                >
                                                                    {summary.approved} Disetujui
                                                                </Badge>
                                                                {summary.partial > 0 && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="border-yellow-500 text-yellow-600 dark:text-yellow-300"
                                                                    >
                                                                        {summary.partial} Partial
                                                                    </Badge>
                                                                )}
                                                                <Badge variant="outline" className="border-red-500 text-red-600 dark:text-red-300">
                                                                    {summary.rejected} Ditolak
                                                                </Badge>
                                                                <Badge variant="outline">{summary.total} Total</Badge>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">
                                                            <p className="line-clamp-2 max-w-xs text-xs">{item.catatan_reviewer || '-'}</p>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex justify-end">
                                                                <Button
                                                                    variant="outline"
                                                                    onClick={() => router.get(route('usulan.pengadaan.show', item.hash_id))}
                                                                    className="cursor-pointer"
                                                                    size="sm"
                                                                >
                                                                    <Eye className="mr-2 h-4 w-4" />
                                                                    Detail
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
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
                                            onClick={() =>
                                                router.get(route('ppk.usulan.rekap', { page: usulan.current_page - 1 }), {}, { preserveState: true })
                                            }
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {usulan.current_page < usulan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() =>
                                                router.get(route('ppk.usulan.rekap', { page: usulan.current_page + 1 }), {}, { preserveState: true })
                                            }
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
