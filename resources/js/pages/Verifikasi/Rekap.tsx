import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Eye } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Verifikasi Transfer', href: '/verifikasi-transfer' },
    { title: 'Rekap', href: '/verifikasi-transfer/rekap/all' },
];

interface Transfer {
    id: number;
    status: 'verified' | 'rejected';
    verified_at?: string | null;
    catatan_verifikator?: string | null;
    pelaksanaan_pengadaan: {
        perencanaan_pengadaan?: {
            judul: string;
        };
    };
    creator?: {
        name: string;
    };
    verifier?: {
        name: string;
    };
    items: { id: number }[];
}

interface PaginatedTransfers {
    data: Transfer[];
    current_page: number;
    last_page: number;
    total: number;
}

interface RekapProps extends PageProps {
    transfers: PaginatedTransfers;
}

export default function VerifikasiRekap({ transfers }: RekapProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Rekap Verifikasi Transfer" />

            <div className="space-y-6">
                <PageHeader
                    title="Rekap Verifikasi Transfer"
                    description="Riwayat transfer stok yang sudah diverifikasi atau ditolak"
                    icon={Eye}
                    actions={
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('verifikasi.transfer.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    }
                />

                <PageContainer className="p-0">
                    <div className="overflow-hidden rounded-3xl border border-white/30 bg-white/40 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/30">
                        {transfers.data.length === 0 ? (
                            <div className="py-10 text-center text-muted-foreground">Belum ada data rekap verifikasi transfer.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[980px] text-sm">
                                    <thead className="glass-strong text-muted-foreground">
                                        <tr className="border-b border-white/30 dark:border-white/10">
                                            <th className="px-4 py-3 text-left font-semibold">Pengadaan</th>
                                            <th className="px-4 py-3 text-left font-semibold">Status</th>
                                            <th className="px-4 py-3 text-left font-semibold">Pemohon</th>
                                            <th className="px-4 py-3 text-left font-semibold">Verifikator</th>
                                            <th className="px-4 py-3 text-left font-semibold">Tanggal Verifikasi</th>
                                            <th className="px-4 py-3 text-left font-semibold">Catatan</th>
                                            <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transfers.data.map((transfer) => (
                                            <tr
                                                key={transfer.id}
                                                className="border-b border-white/20 align-top transition-colors hover:bg-white/30 dark:border-white/10 dark:hover:bg-white/5"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {transfer.pelaksanaan_pengadaan?.perencanaan_pengadaan?.judul ?? `Transfer #${transfer.id}`}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {transfer.status === 'verified' ? (
                                                        <Badge className="bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300">
                                                            Diverifikasi
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                                                            Ditolak
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.creator?.name ?? '-'}</td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.verifier?.name ?? '-'}</td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {transfer.verified_at ? dayjs(transfer.verified_at).format('DD MMM YYYY HH:mm') : '-'}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    <p className="line-clamp-2 max-w-xs">{transfer.catatan_verifikator || '-'}</p>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => router.get(route('verifikasi.transfer.show', transfer.id))}
                                                            className="cursor-pointer"
                                                        >
                                                            <Eye className="mr-2 h-4 w-4" />
                                                            Detail
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </PageContainer>

                {transfers.last_page > 1 && (
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Menampilkan {transfers.data.length} dari {transfers.total} transfer
                        </p>
                        <div className="flex gap-2">
                            {transfers.current_page > 1 && (
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        router.get(
                                            route('verifikasi.transfer.rekap', { page: transfers.current_page - 1 }),
                                            {},
                                            { preserveState: true },
                                        )
                                    }
                                    className="cursor-pointer"
                                >
                                    Sebelumnya
                                </Button>
                            )}
                            {transfers.current_page < transfers.last_page && (
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        router.get(
                                            route('verifikasi.transfer.rekap', { page: transfers.current_page + 1 }),
                                            {},
                                            { preserveState: true },
                                        )
                                    }
                                    className="cursor-pointer"
                                >
                                    Selanjutnya
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
