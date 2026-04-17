import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Check, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Review Perencanaan', href: '/ppk/perencanaan' },
    { title: 'Review Detail', href: '#' },
];

interface PerencanaanItem {
    id: number;
    usulan_pengadaan_item_id?: number;
    source_usulan_items?: { id: number }[];
    nama_barang: string;
    spesifikasi?: string;
    qty: number;
    unit: string;
    estimated_price: number;
    total_estimated_price: number;
}

interface Perencanaan {
    id: number;
    hash_id: string;
    judul: string;
    deskripsi?: string;
    status: string;
    created_at: string;
    total_estimated_value: number;
    items: PerencanaanItem[];
    creator?: {
        name: string;
    };
}

interface ReviewProps extends PageProps {
    perencanaan: Perencanaan;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function PPKPerencanaanReview({ perencanaan }: ReviewProps) {
    const [showRejectDialog, setShowRejectDialog] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        catatan: '',
    });

    const handleApprove = () => {
        router.post(
            route('ppk.perencanaan.approve', perencanaan.hash_id),
            { catatan: data.catatan },
            {
                onSuccess: () => toast.success('Perencanaan berhasil disetujui'),
                onError: () => toast.error('Gagal menyetujui perencanaan'),
            },
        );
    };

    const handleReject = () => {
        if (!data.catatan || data.catatan.length < 10) {
            toast.error('Catatan penolakan minimal 10 karakter');
            return;
        }

        post(route('ppk.perencanaan.reject', perencanaan.hash_id), {
            onSuccess: () => {
                toast.success('Perencanaan berhasil ditolak');
                setShowRejectDialog(false);
            },
            onError: (errors) => {
                if (errors.catatan) {
                    toast.error(errors.catatan);
                } else {
                    toast.error('Gagal menolak perencanaan');
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Review Perencanaan - ${perencanaan.judul}`} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('ppk.perencanaan.index'))}>
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Review Perencanaan Pengadaan</h1>
                            <p className="mt-1 text-muted-foreground">{perencanaan.judul}</p>
                        </div>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Informasi Perencanaan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Diajukan oleh</p>
                                <p className="mt-1">{perencanaan.creator?.name || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Tanggal Pengajuan</p>
                                <p className="mt-1">{dayjs(perencanaan.created_at).format('DD MMMM YYYY HH:mm')}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Jumlah Item</p>
                                <p className="mt-1">{perencanaan.items.length} item</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Estimasi</p>
                                <p className="mt-1 text-lg font-semibold text-primary">{formatCurrency(perencanaan.total_estimated_value)}</p>
                            </div>
                        </div>
                        {perencanaan.deskripsi && (
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Deskripsi</p>
                                <p className="mt-1">{perencanaan.deskripsi}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar Item Pengadaan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {perencanaan.items.map((item) => (
                                <div key={item.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold">{item.nama_barang}</span>
                                            {item.source_usulan_items && item.source_usulan_items.length > 1 ? (
                                                <Badge variant="outline" className="text-xs">
                                                    Gabungan {item.source_usulan_items.length} Usulan
                                                </Badge>
                                            ) : item.usulan_pengadaan_item_id ? (
                                                <Badge variant="outline" className="text-xs">
                                                    Dari Usulan
                                                </Badge>
                                            ) : null}
                                        </div>
                                        {item.spesifikasi && <p className="text-sm whitespace-pre-wrap text-muted-foreground">{item.spesifikasi}</p>}
                                        <div className="mt-1 flex gap-4 text-sm text-muted-foreground">
                                            <span>
                                                Qty: {item.qty} {item.unit}
                                            </span>
                                            <span>Harga: {formatCurrency(Number(item.estimated_price))}/unit</span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold">{formatCurrency(Number(item.total_estimated_price))}</p>
                                    </div>
                                </div>
                            ))}

                            <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                                <span className="text-lg font-semibold">Total Estimasi:</span>
                                <span className="text-2xl font-bold text-primary">{formatCurrency(perencanaan.total_estimated_value)}</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Catatan (Opsional)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            value={data.catatan}
                            onChange={(e) => setData('catatan', e.target.value)}
                            placeholder="Tambahkan catatan jika diperlukan..."
                            rows={3}
                        />
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-4">
                    <Button variant="outline" onClick={() => router.get(route('ppk.perencanaan.index'))}>
                        Kembali
                    </Button>
                    <Button variant="destructive" onClick={() => setShowRejectDialog(true)}>
                        <X className="mr-2 h-4 w-4" />
                        Tolak
                    </Button>
                    <Button onClick={handleApprove} disabled={processing}>
                        <Check className="mr-2 h-4 w-4" />
                        Setujui
                    </Button>
                </div>
            </div>

            {/* Reject Dialog */}
            <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tolak Perencanaan Pengadaan</DialogTitle>
                        <DialogDescription>Berikan alasan penolakan agar Pejabat Pengadaan dapat memperbaiki perencanaan ini.</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>
                                Alasan Penolakan <span className="text-red-500">*</span>
                            </Label>
                            <Textarea
                                value={data.catatan}
                                onChange={(e) => setData('catatan', e.target.value)}
                                placeholder="Jelaskan alasan penolakan (minimal 10 karakter)..."
                                rows={4}
                                className={errors.catatan ? 'border-red-500' : ''}
                            />
                            {errors.catatan && <p className="text-sm text-red-500">{errors.catatan}</p>}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={handleReject} disabled={processing}>
                            <X className="mr-2 h-4 w-4" />
                            {processing ? 'Menolak...' : 'Tolak Perencanaan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
