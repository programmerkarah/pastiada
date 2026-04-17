import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import { Check, CheckCircle, Clock, Eye, FileText, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Review Perencanaan Pengadaan', href: '/ppk/perencanaan' },
];

interface PerencanaanItem {
    id: number;
    nama_barang: string;
    qty: number;
    unit: string;
    estimated_price: number;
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

interface PaginatedPerencanaan {
    data: Perencanaan[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface PPKPerencanaanIndexProps extends PageProps {
    perencanaan: PaginatedPerencanaan;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function PPKPerencanaanIndex({ perencanaan }: PPKPerencanaanIndexProps) {
    const { error, success } = usePage().props as { error?: string; success?: string };
    const [approveDialog, setApproveDialog] = useState<Perencanaan | null>(null);
    const [rejectDialog, setRejectDialog] = useState<Perencanaan | null>(null);
    const [catatan, setCatatan] = useState('');
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (error) {
            toast.error(error);
        } else if (success) {
            toast.success(success);
        }
    }, [error, success]);

    const handleQuickApprove = (item: Perencanaan) => {
        setApproveDialog(item);
        setCatatan('');
    };

    const handleQuickReject = (item: Perencanaan) => {
        setRejectDialog(item);
        setCatatan('');
    };

    const confirmApprove = () => {
        if (!approveDialog) return;
        setProcessing(true);
        router.post(
            route('ppk.perencanaan.approve', approveDialog.hash_id),
            { catatan },
            {
                onSuccess: () => {
                    toast.success('Perencanaan berhasil disetujui');
                    setApproveDialog(null);
                    setCatatan('');
                },
                onError: () => toast.error('Gagal menyetujui perencanaan'),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const confirmReject = () => {
        if (!rejectDialog) return;
        if (!catatan || catatan.length < 10) {
            toast.error('Catatan penolakan minimal 10 karakter');
            return;
        }
        setProcessing(true);
        router.post(
            route('ppk.perencanaan.reject', rejectDialog.hash_id),
            { catatan },
            {
                onSuccess: () => {
                    toast.success('Perencanaan berhasil ditolak');
                    setRejectDialog(null);
                    setCatatan('');
                },
                onError: () => toast.error('Gagal menolak perencanaan'),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Review Perencanaan Pengadaan - PPK" />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:flex-row md:items-start md:justify-between md:p-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Review Perencanaan Pengadaan</h1>
                        <p className="mt-1 text-muted-foreground">Tinjau dan approve/reject perencanaan pengadaan dari Pejabat Pengadaan</p>
                    </div>
                    <Button variant="outline" onClick={() => router.get(route('ppk.perencanaan.rekap'))} className="w-full cursor-pointer md:w-auto">
                        <FileText className="mr-2 h-4 w-4" />
                        Lihat Rekap
                    </Button>
                </div>

                {perencanaan.data.length === 0 ? (
                    <Card className="border-border/70 bg-card/70">
                        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                            <CheckCircle className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Tidak Ada Perencanaan yang Perlu Direview</h3>
                            <p className="max-w-xl text-muted-foreground">
                                Semua perencanaan sudah direview atau belum ada perencanaan baru yang masuk.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <Card className="border-border/70 bg-card/70">
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1140px] text-sm">
                                        <thead className="bg-muted/60 text-muted-foreground dark:bg-muted/40">
                                            <tr className="border-b border-border/70">
                                                <th className="px-4 py-3 text-left font-semibold">Judul</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Pengaju</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold">Item</th>
                                                <th className="px-4 py-3 text-left font-semibold">Total Estimasi</th>
                                                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {perencanaan.data.map((item) => (
                                                <tr key={item.id} className="border-b border-border/60 align-top transition-colors hover:bg-muted/30">
                                                    <td className="px-4 py-3">
                                                        <p className="font-semibold text-foreground">{item.judul}</p>
                                                        {item.deskripsi && (
                                                            <p className="mt-1 line-clamp-2 max-w-md text-xs text-muted-foreground">
                                                                {item.deskripsi}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                                                            <Clock className="mr-1 h-3 w-3" />
                                                            Menunggu Review
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground">{item.creator?.name || '-'}</td>
                                                    <td className="px-4 py-3 text-muted-foreground">
                                                        {dayjs(item.created_at).format('DD MMM YYYY')}
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground">{item.items.length} item</td>
                                                    <td className="px-4 py-3 font-medium">{formatCurrency(item.total_estimated_value)}</td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex justify-end gap-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="cursor-pointer border-green-500/40 text-green-700 hover:bg-green-50 hover:text-green-800 dark:text-green-300 dark:hover:bg-green-950/40"
                                                                onClick={() => handleQuickApprove(item)}
                                                            >
                                                                <Check className="mr-1 h-4 w-4" />
                                                                Setujui
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="cursor-pointer border-red-500/40 text-red-700 hover:bg-red-50 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
                                                                onClick={() => handleQuickReject(item)}
                                                            >
                                                                <X className="mr-1 h-4 w-4" />
                                                                Tolak
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => router.get(route('ppk.perencanaan.show', item.hash_id))}
                                                                className="cursor-pointer"
                                                            >
                                                                <Eye className="mr-1 h-4 w-4" />
                                                                Detail
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>

                        {perencanaan.last_page > 1 && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Menampilkan {perencanaan.data.length} dari {perencanaan.total} perencanaan
                                </p>
                                <div className="flex gap-2">
                                    {perencanaan.current_page > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('ppk.perencanaan.index', { page: perencanaan.current_page - 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {perencanaan.current_page < perencanaan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('ppk.perencanaan.index', { page: perencanaan.current_page + 1 }))}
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

            {/* Approve Confirmation Dialog */}
            <Dialog open={approveDialog !== null} onOpenChange={() => setApproveDialog(null)}>
                <DialogContent className="glass-card bubble-shadow border border-white/30 bg-white/90 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-900/90">
                    <DialogHeader>
                        <DialogTitle>Setujui Perencanaan Pengadaan</DialogTitle>
                        <DialogDescription>
                            Anda akan menyetujui perencanaan: <strong>{approveDialog?.judul}</strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="rounded-xl border border-white/20 bg-white/60 p-4 dark:border-white/10 dark:bg-zinc-900/40">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-muted-foreground">Jumlah Item:</span> {approveDialog?.items.length} item
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Total Estimasi:</span>{' '}
                                    {approveDialog && formatCurrency(approveDialog.total_estimated_value)}
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Catatan (Opsional)</Label>
                            <Textarea
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                                placeholder="Tambahkan catatan jika diperlukan..."
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setApproveDialog(null)} disabled={processing}>
                            Batal
                        </Button>
                        <Button onClick={confirmApprove} disabled={processing}>
                            <Check className="mr-2 h-4 w-4" />
                            {processing ? 'Memproses...' : 'Setujui'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reject Confirmation Dialog */}
            <Dialog open={rejectDialog !== null} onOpenChange={() => setRejectDialog(null)}>
                <DialogContent className="glass-card bubble-shadow border border-white/30 bg-white/90 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-900/90">
                    <DialogHeader>
                        <DialogTitle>Tolak Perencanaan Pengadaan</DialogTitle>
                        <DialogDescription>
                            Berikan alasan penolakan untuk perencanaan: <strong>{rejectDialog?.judul}</strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="rounded-xl border border-white/20 bg-white/60 p-4 dark:border-white/10 dark:bg-zinc-900/40">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <span className="text-muted-foreground">Jumlah Item:</span> {rejectDialog?.items.length} item
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Total Estimasi:</span>{' '}
                                    {rejectDialog && formatCurrency(rejectDialog.total_estimated_value)}
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>
                                Alasan Penolakan <span className="text-red-500">*</span>
                            </Label>
                            <Textarea
                                value={catatan}
                                onChange={(e) => setCatatan(e.target.value)}
                                placeholder="Jelaskan alasan penolakan (minimal 10 karakter)..."
                                rows={3}
                            />
                            <p className="text-xs text-muted-foreground">Minimal 10 karakter</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRejectDialog(null)} disabled={processing}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={confirmReject} disabled={processing || catatan.length < 10}>
                            <X className="mr-2 h-4 w-4" />
                            {processing ? 'Memproses...' : 'Tolak'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
