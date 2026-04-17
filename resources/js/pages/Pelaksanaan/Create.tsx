import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { ArrowLeft, FileText, Save } from 'lucide-react';
import { FormEvent } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Pelaksanaan Pengadaan', href: '/pelaksanaan-pengadaan' },
    { title: 'Buat Baru', href: '/pelaksanaan-pengadaan/create' },
];

interface PerencanaanItem {
    id: number;
    nama_barang: string;
    spesifikasi?: string;
    qty: number;
    unit: string;
    estimated_price: number;
}

interface AvailablePerencanaan {
    id: number;
    judul: string;
    deskripsi?: string;
    total_estimated_value: number;
    items: PerencanaanItem[];
}

interface CreateProps extends PageProps {
    availablePerencanaan: AvailablePerencanaan[];
    preselectedPerencanaanId?: number | null;
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function CreatePelaksanaan({ availablePerencanaan, preselectedPerencanaanId = null }: CreateProps) {
    const { data, setData, post, processing, errors } = useForm({
        perencanaan_pengadaan_id: preselectedPerencanaanId ?? 0,
        keterangan: '',
    });

    const selectedPerencanaan = availablePerencanaan.find((p) => p.id === data.perencanaan_pengadaan_id);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (data.perencanaan_pengadaan_id === 0) {
            toast.error('Pilih perencanaan pengadaan terlebih dahulu');
            return;
        }

        post(route('pelaksanaan.pengadaan.store'), {
            onSuccess: () => toast.success('Pelaksanaan pengadaan berhasil dibuat'),
            onError: () => toast.error('Gagal membuat pelaksanaan pengadaan'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Pelaksanaan Pengadaan" />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Buat Pelaksanaan Pengadaan</h1>
                        <p className="mt-1 text-muted-foreground">Pilih perencanaan pengadaan yang telah disetujui</p>
                    </div>
                    <Button variant="outline" onClick={() => router.get(route('pelaksanaan.pengadaan.index'))}>
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Kembali
                    </Button>
                </div>

                {availablePerencanaan.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-12">
                            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Tidak Ada Perencanaan yang Tersedia</h3>
                            <p className="text-center text-muted-foreground">
                                Belum ada perencanaan pengadaan yang disetujui dan belum memiliki pelaksanaan.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Pilih Perencanaan Pengadaan</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-4">
                                    {availablePerencanaan.map((perencanaan) => (
                                        <Card
                                            key={perencanaan.id}
                                            className={`cursor-pointer transition-all ${
                                                data.perencanaan_pengadaan_id === perencanaan.id
                                                    ? 'border-primary ring-2 ring-primary'
                                                    : 'hover:border-primary/50'
                                            }`}
                                            onClick={() => setData('perencanaan_pengadaan_id', perencanaan.id)}
                                        >
                                            <CardContent className="p-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <h3 className="text-lg font-semibold">{perencanaan.judul}</h3>
                                                        {perencanaan.deskripsi && (
                                                            <p className="mt-1 text-sm text-muted-foreground">{perencanaan.deskripsi}</p>
                                                        )}
                                                        <div className="mt-3 flex gap-6 text-sm">
                                                            <div>
                                                                <span className="font-medium">Jumlah Item:</span> {perencanaan.items.length}
                                                            </div>
                                                            <div>
                                                                <span className="font-medium">Total Estimasi:</span>{' '}
                                                                {formatCurrency(perencanaan.total_estimated_value)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                                {errors.perencanaan_pengadaan_id && (
                                    <p className="text-sm font-medium text-destructive">{errors.perencanaan_pengadaan_id}</p>
                                )}
                            </CardContent>
                        </Card>

                        {selectedPerencanaan && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Detail Item</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b">
                                                    <th className="p-2 text-left">No</th>
                                                    <th className="p-2 text-left">Nama Barang</th>
                                                    <th className="p-2 text-center">Jumlah</th>
                                                    <th className="p-2 text-left">Satuan</th>
                                                    <th className="p-2 text-right">Harga Estimasi</th>
                                                    <th className="p-2 text-left">Spesifikasi</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedPerencanaan.items.map((item, index) => (
                                                    <tr key={item.id} className="border-b">
                                                        <td className="p-2">{index + 1}</td>
                                                        <td className="p-2">{item.nama_barang}</td>
                                                        <td className="p-2 text-center">{item.qty}</td>
                                                        <td className="p-2">{item.unit}</td>
                                                        <td className="p-2 text-right">{formatCurrency(item.estimated_price)}</td>
                                                        <td className="p-2 text-sm whitespace-pre-wrap text-muted-foreground">
                                                            {item.spesifikasi || '-'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle>Keterangan</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    <Label htmlFor="keterangan">Keterangan Tambahan (Opsional)</Label>
                                    <Textarea
                                        id="keterangan"
                                        placeholder="Masukkan keterangan tambahan jika ada..."
                                        value={data.keterangan}
                                        onChange={(e) => setData('keterangan', e.target.value)}
                                        rows={4}
                                    />
                                    {errors.keterangan && <p className="text-sm font-medium text-destructive">{errors.keterangan}</p>}
                                </div>
                            </CardContent>
                        </Card>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={() => router.get(route('pelaksanaan.pengadaan.index'))}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={processing || data.perencanaan_pengadaan_id === 0}>
                                <Save className="mr-2 h-4 w-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Pelaksanaan'}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </AppLayout>
    );
}
