import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { Eye, FileText } from 'lucide-react';

interface Transfer {
    id: number;
    status: 'pending';
    submitted_at: string;
    created_at: string;
    pelaksanaan_pengadaan: {
        perencanaan_pengadaan?: {
            judul: string;
        };
    };
    creator?: {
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

interface VerifikasiIndexProps extends PageProps {
    transfers: PaginatedTransfers;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Verifikasi Transfer', href: '/verifikasi-transfer' },
];

export default function VerifikasiIndex({ transfers }: VerifikasiIndexProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Verifikasi Transfer" />

            <div className="space-y-6">
                <PageHeader
                    title="Verifikasi Transfer"
                    description="Verifikasi usulan transfer stok dari operator persediaan"
                    icon={FileText}
                    actions={
                        <Button
                            variant="outline"
                            onClick={() => router.get(route('verifikasi.transfer.rekap'))}
                            className="cursor-pointer border-white/40 bg-white/70 hover:bg-white dark:border-white/20 dark:bg-zinc-900/50 dark:hover:bg-zinc-900"
                        >
                            <FileText className="mr-2 h-4 w-4" />
                            Lihat Rekap
                        </Button>
                    }
                />

                <PageContainer className="p-0">
                    <div className="overflow-hidden rounded-3xl border border-white/30 bg-white/40 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/30">
                        {transfers.data.length === 0 ? (
                            <div className="py-10 text-center text-muted-foreground">Tidak ada usulan transfer yang menunggu verifikasi.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[920px] text-sm">
                                    <thead className="glass-strong text-muted-foreground">
                                        <tr className="border-b border-white/30 dark:border-white/10">
                                            <th className="px-4 py-3 text-left font-semibold">Pengadaan</th>
                                            <th className="px-4 py-3 text-left font-semibold">Pemohon</th>
                                            <th className="px-4 py-3 text-left font-semibold">Dikirim</th>
                                            <th className="px-4 py-3 text-left font-semibold">Jumlah Item</th>
                                            <th className="px-4 py-3 text-left font-semibold">Status</th>
                                            <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transfers.data.map((transfer) => (
                                            <tr
                                                key={transfer.id}
                                                className="border-b border-white/20 transition-colors hover:bg-white/30 dark:border-white/10 dark:hover:bg-white/5"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {transfer.pelaksanaan_pengadaan?.perencanaan_pengadaan?.judul ?? `Transfer #${transfer.id}`}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.creator?.name ?? '-'}</td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {dayjs(transfer.submitted_at).format('DD MMM YYYY HH:mm')}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.items.length} item</td>
                                                <td className="px-4 py-3">
                                                    <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                                        Menunggu Verifikasi
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => router.get(route('verifikasi.transfer.show', transfer.id))}
                                                            className="cursor-pointer"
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
                        )}
                    </div>
                </PageContainer>

                {transfers.last_page > 1 && (
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Menampilkan {transfers.data.length} dari {transfers.total} usulan transfer
                        </p>
                        <div className="flex gap-2">
                            {transfers.current_page > 1 && (
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        router.get(
                                            route('verifikasi.transfer.index', { page: transfers.current_page - 1 }),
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
                                            route('verifikasi.transfer.index', { page: transfers.current_page + 1 }),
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
