import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowRight, CheckCircle2, Eye, Plus, SendToBack } from 'lucide-react';

interface PelaksanaanItem {
    id: number;
    qty: number;
    qty_received: number;
}

interface Pelaksanaan {
    id: number;
    status: string;
    created_at: string;
    perencanaan_pengadaan?: {
        judul: string;
    };
    items: PelaksanaanItem[];
}

interface Transfer {
    id: number;
    status: 'pending' | 'verified' | 'rejected';
    submitted_at?: string | null;
    verified_at?: string | null;
    created_at: string;
    pelaksanaan_pengadaan: {
        id: number;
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

interface TransferIndexProps extends PageProps {
    availablePelaksanaan: Pelaksanaan[];
    transfers: PaginatedTransfers;
    canInitiate: boolean;
    canProcess: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Transfer Stok', href: '/transfer-stok' },
];

const statusConfig: Record<Transfer['status'], { label: string; className: string }> = {
    pending: {
        label: 'Draft / Menunggu Proses',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    },
    verified: {
        label: 'Diverifikasi',
        className: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300',
    },
    rejected: {
        label: 'Ditolak',
        className: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    },
};

export default function TransferIndex({ availablePelaksanaan, transfers, canInitiate, canProcess }: TransferIndexProps) {
    const handleCreateTransfer = (pelaksanaanId: number) => {
        router.post(route('transfer.stok.store'), {
            pelaksanaan_pengadaan_id: pelaksanaanId,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Transfer Stok" />

            <div className="glass-card bubble-shadow space-y-6 rounded-2xl border border-white/30 p-4 md:p-6 dark:border-white/10">
                <PageHeader
                    icon={SendToBack}
                    title="Transfer Stok"
                    description="Kelola transfer stok dari hasil pengadaan ke persediaan"
                    actions={
                        <div className="flex flex-wrap gap-2">
                            {canInitiate && (
                                <Button variant="outline" onClick={() => router.get(route('transfer.stok.create'))} className="cursor-pointer">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Buat Usulan Transfer
                                </Button>
                            )}
                            {canProcess && (
                                <Button variant="outline" onClick={() => router.get(route('verifikasi.transfer.index'))} className="cursor-pointer">
                                    <SendToBack className="mr-2 h-4 w-4" />
                                    Ke Antrean Verifikasi
                                </Button>
                            )}
                        </div>
                    }
                />

                <div className="glass bubble-shadow overflow-hidden rounded-xl border border-white/20 dark:border-white/10">
                    <div className="p-0">
                        <div className="flex items-center justify-between border-b border-white/20 px-4 py-3 dark:border-white/10">
                            <h2 className="text-sm font-semibold text-muted-foreground">Pengadaan Selesai Siap Ditransfer</h2>
                            <Badge variant="outline">{availablePelaksanaan.length} pengadaan</Badge>
                        </div>

                        {availablePelaksanaan.length === 0 ? (
                            <div className="py-10 text-center">
                                <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                                <p className="font-medium">Tidak ada pengadaan selesai yang belum ditransfer</p>
                                <p className="mt-1 text-sm text-muted-foreground">Daftar ini otomatis menampilkan pengadaan dengan status selesai.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[980px] text-sm">
                                    <thead className="glass-strong">
                                        <tr className="border-b border-white/20 dark:border-white/10">
                                            <th className="px-4 py-3 text-left font-semibold">Judul Pengadaan</th>
                                            <th className="px-4 py-3 text-left font-semibold">Tanggal Selesai</th>
                                            <th className="px-4 py-3 text-left font-semibold">Jumlah Item</th>
                                            <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {availablePelaksanaan.map((pelaksanaan) => (
                                            <tr
                                                key={pelaksanaan.id}
                                                className="border-b border-white/10 align-top hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {pelaksanaan.perencanaan_pengadaan?.judul ?? `Pengadaan #${pelaksanaan.id}`}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {dayjs(pelaksanaan.created_at).format('DD MMM YYYY')}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{pelaksanaan.items.length} item</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end">
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleCreateTransfer(pelaksanaan.id)}
                                                            disabled={!canInitiate}
                                                            className="cursor-pointer"
                                                        >
                                                            Kirim ke Usulan Transfer
                                                            <ArrowRight className="ml-2 h-4 w-4" />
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
                </div>

                <div className="glass bubble-shadow overflow-hidden rounded-xl border border-white/20 dark:border-white/10">
                    <div className="p-0">
                        <div className="border-b border-white/20 px-4 py-3 dark:border-white/10">
                            <h2 className="text-sm font-semibold text-muted-foreground">Daftar Usulan Transfer Stok</h2>
                        </div>

                        {transfers.data.length === 0 ? (
                            <div className="py-10 text-center text-muted-foreground">Belum ada usulan transfer stok.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[980px] text-sm">
                                    <thead className="glass-strong">
                                        <tr className="border-b border-white/20 dark:border-white/10">
                                            <th className="px-4 py-3 text-left font-semibold">Pengadaan</th>
                                            <th className="px-4 py-3 text-left font-semibold">Status</th>
                                            <th className="px-4 py-3 text-left font-semibold">Pemohon</th>
                                            <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                            <th className="px-4 py-3 text-left font-semibold">Item</th>
                                            <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transfers.data.map((transfer) => (
                                            <tr
                                                key={transfer.id}
                                                className="border-b border-white/10 align-top hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                            >
                                                <td className="px-4 py-3 font-medium text-foreground">
                                                    {transfer.pelaksanaan_pengadaan?.perencanaan_pengadaan?.judul ?? `Transfer #${transfer.id}`}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge className={statusConfig[transfer.status].className}>
                                                        {statusConfig[transfer.status].label}
                                                    </Badge>
                                                    {transfer.submitted_at && transfer.status === 'pending' && (
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            Dikirim: {dayjs(transfer.submitted_at).format('DD MMM YYYY HH:mm')}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.creator?.name ?? '-'}</td>
                                                <td className="px-4 py-3 text-muted-foreground">
                                                    {dayjs(transfer.created_at).format('DD MMM YYYY')}
                                                </td>
                                                <td className="px-4 py-3 text-muted-foreground">{transfer.items.length} item</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => router.get(route('transfer.stok.show', transfer.id))}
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
                </div>
            </div>
        </AppLayout>
    );
}
