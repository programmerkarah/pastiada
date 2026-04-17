import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Check, X } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Verifikasi Transfer', href: '/verifikasi-transfer' },
    { title: 'Review', href: '#' },
];

interface TransferItem {
    id: number;
    nama_barang: string;
    merk?: string | null;
    jenis?: string | null;
    qty: number;
    unit: string;
    persediaan?: {
        id_barang: number;
        nama_barang: string;
        merk: string;
        kategori: string;
    } | null;
}

interface Transfer {
    id: number;
    status: 'pending' | 'verified' | 'rejected';
    submitted_at: string;
    verified_at?: string | null;
    catatan_verifikator?: string | null;
    keterangan?: string | null;
    pelaksanaan_pengadaan: {
        perencanaan_pengadaan?: {
            judul: string;
        };
    };
    creator?: {
        name: string;
    };
    items: TransferItem[];
}

interface ReviewProps extends PageProps {
    transfer: Transfer;
    canVerify: boolean;
}

export default function VerifikasiReview({ transfer, canVerify }: ReviewProps) {
    const [catatan, setCatatan] = useState('');
    const statusBadge =
        transfer.status === 'verified' ? (
            <Badge className="bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300">Diverifikasi</Badge>
        ) : transfer.status === 'rejected' ? (
            <Badge className="bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300">Ditolak</Badge>
        ) : (
            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">Menunggu Verifikasi</Badge>
        );

    const submit = (action: 'approve' | 'reject') => {
        if (!canVerify) {
            return;
        }

        router.post(route('verifikasi.transfer.verify', transfer.id), {
            action,
            catatan_verifikator: catatan,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Review Transfer #${transfer.id}`} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.get(route(canVerify ? 'verifikasi.transfer.index' : 'verifikasi.transfer.rekap'))}
                        className="cursor-pointer"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Review Transfer #{transfer.id}</h1>
                        <p className="mt-1 text-muted-foreground">
                            {transfer.pelaksanaan_pengadaan?.perencanaan_pengadaan?.judul ?? `Transfer #${transfer.id}`}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {statusBadge}
                            <span>Dikirim {dayjs(transfer.submitted_at).format('DD MMM YYYY HH:mm')}</span>
                            <span>Pemohon: {transfer.creator?.name ?? '-'}</span>
                            {transfer.verified_at ? <span>Diverifikasi {dayjs(transfer.verified_at).format('DD MMM YYYY HH:mm')}</span> : null}
                        </div>
                    </div>
                </div>

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <CardTitle>Catatan Pemohon</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">{transfer.keterangan || '-'}</p>
                    </CardContent>
                </Card>

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <CardTitle>Detail Mapping Barang</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[980px] text-sm">
                                <thead className="bg-muted/60 text-muted-foreground dark:bg-muted/40">
                                    <tr className="border-b border-border/70">
                                        <th className="px-4 py-3 text-left font-semibold">Nama Barang</th>
                                        <th className="px-4 py-3 text-left font-semibold">Qty</th>
                                        <th className="px-4 py-3 text-left font-semibold">Satuan</th>
                                        <th className="px-4 py-3 text-left font-semibold">Target Persediaan</th>
                                        <th className="px-4 py-3 text-left font-semibold">Kategori</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transfer.items.map((item) => (
                                        <tr key={item.id} className="border-b border-border/60 align-top">
                                            <td className="px-4 py-3 font-medium text-foreground">
                                                {item.nama_barang}
                                                {item.merk ? <p className="text-xs text-muted-foreground">{item.merk}</p> : null}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.qty}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.unit}</td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {item.persediaan ? `${item.persediaan.nama_barang} (${item.persediaan.merk})` : 'Barang baru'}
                                            </td>
                                            <td className="px-4 py-3 text-muted-foreground">{item.jenis || item.persediaan?.kategori || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                {canVerify ? (
                    <Card className="border-border/70 bg-card/70">
                        <CardHeader>
                            <CardTitle>Keputusan Verifikasi</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Catatan Verifikator (opsional untuk setuju, wajib saat tolak)</Label>
                                <Textarea
                                    value={catatan}
                                    onChange={(event) => setCatatan(event.target.value)}
                                    rows={4}
                                    placeholder="Tuliskan catatan verifikasi"
                                />
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button className="cursor-pointer" onClick={() => submit('approve')}>
                                    <Check className="mr-2 h-4 w-4" />
                                    Setujui dan Transfer Stok
                                </Button>
                                <Button
                                    variant="destructive"
                                    className="cursor-pointer"
                                    onClick={() => submit('reject')}
                                    disabled={catatan.trim().length < 5}
                                >
                                    <X className="mr-2 h-4 w-4" />
                                    Tolak Transfer
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="border-border/70 bg-card/70">
                        <CardHeader>
                            <CardTitle>Catatan Verifikasi</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">{transfer.catatan_verifikator || '-'}</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
