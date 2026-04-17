import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';

interface DraftTambahBarang {
    id_barang: number;
    nama_barang: string;
    merk: string;
    kategori: string;
    satuan: string;
    jumlah_barang: number;
    operator_name: string;
    created_at: string | null;
}

interface VerifikasiTambahBarangProps extends PageProps {
    drafts: DraftTambahBarang[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Persediaan', href: '/stok-barang' },
    { title: 'Verifikasi Tambah Barang', href: '/persediaan/verifikasi-tambah' },
];

export default function VerifikasiTambahBarang({ drafts }: VerifikasiTambahBarangProps) {
    const [confirmationAction, setConfirmationAction] = useState<'approve' | 'reject' | null>(null);
    const [selectedDraft, setSelectedDraft] = useState<DraftTambahBarang | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [alasanPenolakan, setAlasanPenolakan] = useState('');
    const [alasanError, setAlasanError] = useState<string | null>(null);

    const approveDraft = (idBarang: number) => {
        setIsSubmitting(true);
        router.post(route('persediaan.verifikasi', { id: idBarang }), {}, { onFinish: () => setIsSubmitting(false) });
    };

    const rejectDraft = (idBarang: number) => {
        setIsSubmitting(true);
        router.post(
            route('persediaan.reject_tambah', { id: idBarang }),
            { alasan_penolakan: alasanPenolakan },
            {
                onError: (errors) => {
                    setAlasanError((errors.alasan_penolakan as string) ?? 'Alasan penolakan wajib diisi.');
                },
                onFinish: () => setIsSubmitting(false),
            },
        );
    };

    const openConfirmation = (draft: DraftTambahBarang, action: 'approve' | 'reject') => {
        setSelectedDraft(draft);
        setConfirmationAction(action);
        setAlasanPenolakan('');
        setAlasanError(null);
    };

    const closeConfirmation = () => {
        if (isSubmitting) {
            return;
        }

        setSelectedDraft(null);
        setConfirmationAction(null);
        setAlasanPenolakan('');
        setAlasanError(null);
    };

    const submitConfirmation = () => {
        if (!selectedDraft || !confirmationAction) {
            return;
        }

        if (confirmationAction === 'approve') {
            approveDraft(selectedDraft.id_barang);

            return;
        }

        if (alasanPenolakan.trim().length < 5) {
            setAlasanError('Alasan penolakan minimal 5 karakter.');

            return;
        }

        rejectDraft(selectedDraft.id_barang);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Verifikasi Tambah Barang" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">Verifikasi Tambah Barang</h1>
                    <p className="text-sm text-muted-foreground">Setujui atau tolak pengajuan barang baru dari operator.</p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/70">
                    {drafts.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">
                            Tidak ada pengajuan tambah barang yang menunggu verifikasi.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[920px] text-sm">
                                <thead className="bg-muted/50 text-muted-foreground">
                                    <tr className="border-b border-border/70">
                                        <th className="px-4 py-3 text-left font-medium">Nama Barang</th>
                                        <th className="px-4 py-3 text-left font-medium">Merk</th>
                                        <th className="px-4 py-3 text-left font-medium">Kategori</th>
                                        <th className="px-4 py-3 text-left font-medium">Satuan</th>
                                        <th className="px-4 py-3 text-left font-medium">Jumlah</th>
                                        <th className="px-4 py-3 text-left font-medium">Operator</th>
                                        <th className="px-4 py-3 text-left font-medium">Tanggal</th>
                                        <th className="px-4 py-3 text-right font-medium">Keputusan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {drafts.map((draft) => (
                                        <tr key={draft.id_barang} className="border-b border-border/60">
                                            <td className="px-4 py-3 font-medium">{draft.nama_barang}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{draft.merk}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{draft.kategori}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{draft.satuan}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{draft.jumlah_barang}</td>
                                            <td className="px-4 py-3 text-muted-foreground">{draft.operator_name}</td>
                                            <td className="px-4 py-3 text-muted-foreground">
                                                {draft.created_at ? dayjs(draft.created_at).format('DD MMM YYYY HH:mm') : '-'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="cursor-pointer bg-emerald-600 text-white hover:bg-emerald-700"
                                                        onClick={() => openConfirmation(draft, 'approve')}
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                        Setujui
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="destructive"
                                                        className="cursor-pointer"
                                                        onClick={() => openConfirmation(draft, 'reject')}
                                                    >
                                                        <XCircle className="h-4 w-4" />
                                                        Tolak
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

            <Dialog open={selectedDraft !== null && confirmationAction !== null} onOpenChange={closeConfirmation}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{confirmationAction === 'approve' ? 'Konfirmasi Persetujuan' : 'Konfirmasi Penolakan'}</DialogTitle>
                        <DialogDescription>
                            {confirmationAction === 'approve'
                                ? 'Pastikan data barang sudah benar sebelum menyetujui pengajuan ini.'
                                : 'Pastikan pengajuan ini memang perlu ditolak agar tidak terjadi kesalahan verifikasi.'}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedDraft ? (
                        <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 text-sm">
                            <div className="grid gap-2">
                                <p>
                                    <span className="font-medium">Nama Barang:</span> {selectedDraft.nama_barang}
                                </p>
                                <p>
                                    <span className="font-medium">Merk:</span> {selectedDraft.merk}
                                </p>
                                <p>
                                    <span className="font-medium">Kategori:</span> {selectedDraft.kategori}
                                </p>
                                <p>
                                    <span className="font-medium">Jumlah:</span> {selectedDraft.jumlah_barang} {selectedDraft.satuan}
                                </p>
                                <p>
                                    <span className="font-medium">Operator:</span> {selectedDraft.operator_name}
                                </p>
                            </div>
                        </div>
                    ) : null}

                    {confirmationAction === 'reject' ? (
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-foreground">Alasan Penolakan</label>
                            <Textarea
                                value={alasanPenolakan}
                                onChange={(event) => {
                                    setAlasanPenolakan(event.target.value);
                                    if (alasanError) {
                                        setAlasanError(null);
                                    }
                                }}
                                placeholder="Tuliskan alasan penolakan pengajuan barang"
                                rows={4}
                                className="resize-none"
                            />
                            <p className="text-xs text-muted-foreground">Alasan ini akan dikirim ke operator melalui notifikasi.</p>
                            {alasanError ? <p className="text-xs font-medium text-red-600 dark:text-red-400">{alasanError}</p> : null}
                        </div>
                    ) : null}

                    <DialogFooter>
                        <Button type="button" variant="outline" className="cursor-pointer" onClick={closeConfirmation} disabled={isSubmitting}>
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant={confirmationAction === 'approve' ? 'default' : 'destructive'}
                            className={
                                confirmationAction === 'approve'
                                    ? 'cursor-pointer bg-emerald-600 text-white hover:bg-emerald-700'
                                    : 'cursor-pointer bg-red-600 text-white hover:bg-red-700'
                            }
                            onClick={submitConfirmation}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Memproses...' : confirmationAction === 'approve' ? 'Ya, Setujui' : 'Ya, Tolak'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
