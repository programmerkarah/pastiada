import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Transfer Stok', href: '/transfer-stok' },
    { title: 'Buat Usulan Transfer', href: '/transfer-stok/create' },
];

interface PelaksanaanItem {
    id: number;
}

interface Pelaksanaan {
    id: number;
    created_at: string;
    perencanaan_pengadaan?: {
        judul: string;
    };
    items: PelaksanaanItem[];
}

interface CreateProps extends PageProps {
    availablePelaksanaan: Pelaksanaan[];
    preselectedPelaksanaanId?: number | null;
}

export default function TransferCreate({ availablePelaksanaan, preselectedPelaksanaanId = null }: CreateProps) {
    const [selectedPelaksanaanId, setSelectedPelaksanaanId] = useState<number | null>(preselectedPelaksanaanId);

    useEffect(() => {
        setSelectedPelaksanaanId(preselectedPelaksanaanId);
    }, [preselectedPelaksanaanId]);

    const selectedExists = useMemo(() => {
        if (!selectedPelaksanaanId) {
            return false;
        }

        return availablePelaksanaan.some((pelaksanaan) => pelaksanaan.id === selectedPelaksanaanId);
    }, [availablePelaksanaan, selectedPelaksanaanId]);

    const handleCreateTransfer = (pelaksanaanId: number) => {
        router.post(route('transfer.stok.store'), {
            pelaksanaan_pengadaan_id: pelaksanaanId,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Usulan Transfer Stok" />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:flex-row md:items-start md:justify-between md:p-6">
                    <div className="flex items-start gap-3">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('transfer.stok.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Buat Usulan Transfer Stok</h1>
                            <p className="mt-1 text-muted-foreground">Pilih pengadaan selesai untuk dikirim ke proses mapping operator persediaan</p>
                        </div>
                    </div>
                    <Badge variant="outline">{availablePelaksanaan.length} tersedia</Badge>
                </div>

                <Card className="border-border/70 bg-card/70">
                    <CardContent className="p-0">
                        {availablePelaksanaan.length === 0 ? (
                            <div className="py-10 text-center text-muted-foreground">Tidak ada pengadaan selesai yang siap ditransfer.</div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[920px] text-sm">
                                    <thead className="bg-muted/60 text-muted-foreground dark:bg-muted/40">
                                        <tr className="border-b border-border/70">
                                            <th className="px-4 py-3 text-left font-semibold">Judul Pengadaan</th>
                                            <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                            <th className="px-4 py-3 text-left font-semibold">Jumlah Item</th>
                                            <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {availablePelaksanaan.map((pelaksanaan) => (
                                            <tr key={pelaksanaan.id} className="border-b border-border/60 align-top">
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
                                                            className={`cursor-pointer ${selectedPelaksanaanId === pelaksanaan.id ? 'bg-indigo-600 hover:bg-indigo-700' : ''}`}
                                                        >
                                                            {selectedPelaksanaanId === pelaksanaan.id
                                                                ? 'Lanjutkan ke Transfer Stok'
                                                                : 'Kirim ke Usulan Transfer'}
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
                    </CardContent>
                </Card>

                {selectedPelaksanaanId && !selectedExists ? (
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                        Pelaksanaan yang dipilih tidak tersedia untuk transfer (mungkin sudah ditransfer sebelumnya).
                    </p>
                ) : null}
            </div>
        </AppLayout>
    );
}
