import { RejectAllModal } from '@/components/reject-all-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Check, CheckCircle, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Review Usulan', href: '/ppk/usulan' },
    { title: 'Review Detail', href: '#' },
];

interface UsulanItem {
    id: number;
    nama_barang: string;
    qty_requested: number;
    unit: string;
    spesifikasi?: string;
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

interface ReviewProps extends PageProps {
    usulan: Usulan;
}

interface ItemReview {
    id: number;
    action: 'approve' | 'reject';
    qty_approved: number;
    catatan_ppk?: string;
    nama_barang: string;
}

type FormData = {
    items: ItemReview[];
    catatan_umum?: string;
};

export default function PPKUsulanReview({ usulan }: ReviewProps) {
    const { data, setData, post, processing } = useForm<FormData>({
        items: usulan.items.map((item) => ({
            id: item.id,
            action: 'approve' as const,
            qty_approved: item.qty_requested,
            catatan_ppk: '',
            nama_barang: item.nama_barang,
        })),
        catatan_umum: '',
    });

    const [itemStates, setItemStates] = useState<Record<number, 'approve' | 'reject'>>(
        usulan.items.reduce((acc, item) => ({ ...acc, [item.id]: 'approve' as const }), {}),
    );

    const [rejectAllModalOpen, setRejectAllModalOpen] = useState(false);
    const [confirmAllRejectModalOpen, setConfirmAllRejectModalOpen] = useState(false);

    const updateItemAction = (index: number, action: 'approve' | 'reject') => {
        const newItems = [...data.items];
        newItems[index] = {
            ...newItems[index],
            action,
            qty_approved: action === 'approve' ? usulan.items[index].qty_requested : 0,
        };
        setData('items', newItems);
        setItemStates((prev) => ({ ...prev, [newItems[index].id]: action }));
    };

    const updateItemQty = (index: number, qty: number) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], qty_approved: qty };
        setData('items', newItems);
    };

    const updateItemNote = (index: number, note: string) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], catatan_ppk: note };
        setData('items', newItems);
    };

    const handleSubmit = () => {
        if (data.items.every((item) => item.action === 'reject')) {
            setConfirmAllRejectModalOpen(true);
            return;
        }

        post(route('ppk.usulan.review', usulan.hash_id), {
            onSuccess: () => {
                toast.success('Review berhasil disimpan');
            },
            onError: () => {
                toast.error('Gagal menyimpan review');
            },
        });
    };

    const approveAllItems = () => {
        const newItems = data.items.map((item, index) => ({
            ...item,
            action: 'approve' as const,
            qty_approved: usulan.items[index].qty_requested,
        }));
        setData('items', newItems);
        setItemStates(usulan.items.reduce((acc, item) => ({ ...acc, [item.id]: 'approve' as const }), {}));
        toast.success('Semua item disetujui');
    };

    const rejectAllItems = () => {
        setRejectAllModalOpen(true);
    };

    const handleConfirmRejectAll = () => {
        const newItems = data.items.map((item) => ({
            ...item,
            action: 'reject' as const,
            qty_approved: 0,
        }));
        setData('items', newItems);
        setItemStates(usulan.items.reduce((acc, item) => ({ ...acc, [item.id]: 'reject' as const }), {}));
        setRejectAllModalOpen(false);
        toast.info('Semua item ditolak');
    };

    const handleConfirmAllReject = () => {
        setConfirmAllRejectModalOpen(false);
        post(route('ppk.usulan.review', usulan.hash_id), {
            onSuccess: () => {
                toast.success('Review berhasil disimpan');
            },
            onError: () => {
                toast.error('Gagal menyimpan review');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Review Usulan - ${usulan.judul}`} />

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('ppk.usulan.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Review Usulan Pengadaan</h1>
                            <p className="mt-1 text-muted-foreground">{usulan.judul}</p>
                        </div>
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Informasi Usulan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Diajukan oleh</p>
                                <p className="mt-1">{usulan.user.name}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Tanggal Pengajuan</p>
                                <p className="mt-1">{dayjs(usulan.created_at).format('DD MMMM YYYY HH:mm')}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Jumlah Item</p>
                                <p className="mt-1">{usulan.items.length} item</p>
                            </div>
                        </div>
                        {usulan.keterangan && (
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Keterangan</p>
                                <p className="mt-1">{usulan.keterangan}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle>Review Item</CardTitle>
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={approveAllItems}
                                className="cursor-pointer bg-green-400 text-neutral-900 hover:bg-green-600"
                            >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Setujui Semua
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={rejectAllItems}
                                className="cursor-pointer bg-red-400 text-neutral-900 hover:bg-red-600"
                            >
                                <X className="mr-2 h-4 w-4" />
                                Tolak Semua
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {usulan.items.map((item, index) => {
                            const isApproved = itemStates[item.id] === 'approve';

                            return (
                                <Card key={item.id} className={`border-2 ${isApproved ? 'border-green-500' : 'border-red-500'}`}>
                                    <CardContent className="pt-6">
                                        <div className="space-y-4">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="mb-2 flex items-center gap-3">
                                                        <h4 className="text-lg font-semibold">{item.nama_barang}</h4>
                                                        <Badge className={isApproved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                                                            {isApproved ? 'Disetujui' : 'Ditolak'}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground">
                                                        Jumlah diminta: {item.qty_requested} {item.unit}
                                                    </p>
                                                    {item.spesifikasi && (
                                                        <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{item.spesifikasi}</p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                <div className="space-y-2">
                                                    <Label>Keputusan *</Label>
                                                    <Select
                                                        value={data.items[index].action}
                                                        onValueChange={(value: 'approve' | 'reject') => updateItemAction(index, value)}
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="approve">
                                                                <div className="flex items-center">
                                                                    <Check className="mr-2 h-4 w-4 text-green-600" />
                                                                    Setujui
                                                                </div>
                                                            </SelectItem>
                                                            <SelectItem value="reject">
                                                                <div className="flex items-center">
                                                                    <X className="mr-2 h-4 w-4 text-red-600" />
                                                                    Tolak
                                                                </div>
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>

                                                {isApproved && (
                                                    <div className="space-y-2">
                                                        <Label>
                                                            Jumlah Disetujui *{' '}
                                                            <span className="text-sm text-muted-foreground">(max: {item.qty_requested})</span>
                                                        </Label>
                                                        <Input
                                                            type="number"
                                                            min="1"
                                                            max={item.qty_requested}
                                                            value={data.items[index].qty_approved}
                                                            onChange={(e) => updateItemQty(index, parseInt(e.target.value) || 0)}
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Catatan PPK</Label>
                                                <Textarea
                                                    value={data.items[index].catatan_ppk || ''}
                                                    onChange={(e) => updateItemNote(index, e.target.value)}
                                                    placeholder="Catatan tambahan untuk item ini (opsional)"
                                                    rows={2}
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Catatan Umum</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            value={data.catatan_umum || ''}
                            onChange={(e) => setData('catatan_umum', e.target.value)}
                            placeholder="Catatan umum untuk seluruh usulan (opsional)"
                            rows={4}
                        />
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => router.get(route('ppk.usulan.index'))} className="cursor-pointer">
                        Batal
                    </Button>
                    <Button onClick={handleSubmit} disabled={processing} className="cursor-pointer bg-sky-600 text-white hover:bg-sky-700">
                        <Check className="mr-2 h-4 w-4" />
                        Simpan Review
                    </Button>
                </div>

                {/* Modals */}
                <RejectAllModal
                    isOpen={rejectAllModalOpen}
                    title="Tolak Semua Item"
                    description="Semua status item pada review ini akan diubah menjadi Ditolak. Anda bisa meninjau ulang sebelum menyimpan review."
                    itemCount={usulan.items.length}
                    itemDitolak={usulan.items.map((item) => ({
                        id: item.id,
                        nama_barang: item.nama_barang,
                        catatan_ppk: data.items.find((reviewItem) => reviewItem.id === item.id)?.catatan_ppk,
                    }))}
                    itemListTitle="Daftar Barang yang Akan Ditolak"
                    confirmLabel="Ya, Ubah Semua Menjadi Ditolak"
                    showReason={false}
                    onConfirm={handleConfirmRejectAll}
                    onCancel={() => setRejectAllModalOpen(false)}
                />

                <RejectAllModal
                    isOpen={confirmAllRejectModalOpen}
                    title="Konfirmasi Penolakan Semua Item"
                    description="Anda akan menyimpan review dengan Status semua item ditolak. Apakah Anda yakin untuk melanjutkan?"
                    itemCount={data.items.length}
                    itemDitolak={data.items}
                    itemListTitle="Daftar Barang yang Ditolak"
                    confirmLabel="Ya, Simpan Review"
                    showReason={true}
                    onConfirm={handleConfirmAllReject}
                    onCancel={() => setConfirmAllRejectModalOpen(false)}
                    isLoading={processing}
                />
            </div>
        </AppLayout>
    );
}
