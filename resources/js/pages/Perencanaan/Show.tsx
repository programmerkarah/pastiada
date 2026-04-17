import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import dayjs from 'dayjs';
import {
    AlertTriangle,
    ArrowLeft,
    Ban,
    Check,
    CheckCircle,
    Clock,
    Edit,
    FileText,
    Minus,
    Package,
    Plus,
    RefreshCcw,
    Save,
    Send,
    Trash2,
    XCircle,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface PerencanaanItem {
    id: number;
    usulan_pengadaan_item_id?: number;
    source_usulan_items?: AvailableItem[];
    nama_barang: string;
    spesifikasi?: string;
    qty: number;
    unit: string;
    estimated_price: number;
    total_estimated_price: number;
    usulan_item?: {
        id: number;
        usulan: {
            id: number;
            judul: string;
        };
    };
}

interface Perencanaan {
    id: number;
    hash_id: string;
    judul: string;
    deskripsi?: string;
    status: string;
    created_at: string;
    approved_at?: string;
    catatan_ppk?: string;
    total_estimated_value: number;
    items: PerencanaanItem[];
    creator?: {
        id: number;
        name: string;
    };
    approver?: {
        id: number;
        name: string;
    };
}

interface AvailableItem {
    id: number;
    nama_barang: string;
    spesifikasi?: string;
    qty_requested: number;
    qty_approved: number;
    unit: string;
    estimated_price: number;
    usulan_pengadaan: {
        id: number;
        judul: string;
        user: {
            name: string;
        };
    };
}

interface ShowProps extends PageProps {
    perencanaan: Perencanaan;
    canEdit: boolean;
    availableItems: AvailableItem[];
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    draft: {
        label: 'Draft',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        icon: FileText,
    },
    submitted: {
        label: 'Menunggu Persetujuan PPK',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        icon: Clock,
    },
    approved: {
        label: 'Disetujui PPK',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        icon: CheckCircle,
    },
    rejected: {
        label: 'Ditolak PPK',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        icon: XCircle,
    },
    cancelled: {
        label: 'Dibatalkan',
        className: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
        icon: Ban,
    },
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

type FormData = {
    judul: string;
    deskripsi: string;
    items: {
        id?: number;
        usulan_pengadaan_item_id?: number;
        source_usulan_pengadaan_item_ids: number[];
        nama_barang: string;
        spesifikasi: string;
        qty: number;
        unit: string;
        estimated_price: number;
        isMergedFromUsulan: boolean;
    }[];
};

const buildFormState = (perencanaan: Perencanaan): FormData => ({
    judul: perencanaan.judul,
    deskripsi: perencanaan.deskripsi || '',
    items: perencanaan.items.map((item) => ({
        id: item.id,
        usulan_pengadaan_item_id: item.usulan_pengadaan_item_id,
        source_usulan_pengadaan_item_ids:
            item.source_usulan_items?.map((sourceItem) => sourceItem.id) ?? (item.usulan_pengadaan_item_id ? [item.usulan_pengadaan_item_id] : []),
        nama_barang: item.nama_barang,
        spesifikasi: item.spesifikasi || '',
        qty: item.qty,
        unit: item.unit,
        estimated_price: Number(item.estimated_price),
        isMergedFromUsulan: (item.source_usulan_items?.length ?? 0) > 1,
    })),
});

export default function ShowPerencanaan({ perencanaan, canEdit, availableItems }: ShowProps) {
    const authUserRole = ((usePage().props as any).auth?.user?.role as string | undefined) ?? '';
    const [isEditing, setIsEditing] = useState(false);
    const [deleteDialog, setDeleteDialog] = useState(false);
    const [cancelDialog, setCancelDialog] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showSelectDialog, setShowSelectDialog] = useState(false);
    const [selectedUsulanItems, setSelectedUsulanItems] = useState<number[]>([]);
    const [showMergeDialog, setShowMergeDialog] = useState(false);
    const [mergeBaseUsulanId, setMergeBaseUsulanId] = useState<number | null>(null);
    const [mergeDraft, setMergeDraft] = useState({
        nama_barang: '',
        spesifikasi: '',
        estimated_price: 0,
    });

    const canEditStatus = canEdit && (perencanaan.status === 'draft' || perencanaan.status === 'rejected');
    const canSubmit = canEdit && perencanaan.status === 'draft';
    const canCancel = canEdit && ['draft', 'rejected'].includes(perencanaan.status);
    const canDelete = canEdit && perencanaan.status === 'draft';
    const canReopen = canEdit && perencanaan.status === 'rejected';
    const canContinueToPelaksanaan = authUserRole === 'Pejabat Pengadaan' && perencanaan.status === 'approved';

    const { data, setData, put, processing, errors } = useForm<FormData>(buildFormState(perencanaan));
    const lastPerencanaanIdRef = useRef(perencanaan.id);

    useEffect(() => {
        if (lastPerencanaanIdRef.current !== perencanaan.id) {
            lastPerencanaanIdRef.current = perencanaan.id;
            setData(buildFormState(perencanaan));
            setIsEditing(false);
        }
    }, [perencanaan.id, perencanaan, setData]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Pengadaan Barang', href: '#' },
        { title: 'Perencanaan Pengadaan', href: '/perencanaan-pengadaan' },
        { title: perencanaan.judul, href: `/perencanaan-pengadaan/${perencanaan.id}` },
    ];

    const statusConfig = STATUS_CONFIG[perencanaan.status] || STATUS_CONFIG.draft;
    const StatusIcon = statusConfig.icon;

    const addItem = () => {
        setData('items', [
            ...data.items,
            {
                nama_barang: '',
                spesifikasi: '',
                qty: 1,
                unit: '',
                estimated_price: 0,
                source_usulan_pengadaan_item_ids: [],
                isMergedFromUsulan: false,
            },
        ]);
    };

    const removeItem = (index: number) => {
        if (data.items.length === 1) {
            toast.error('Minimal harus ada 1 item');
            return;
        }
        const newItems = data.items.filter((_, i) => i !== index);
        setData('items', newItems);
    };

    const updateItem = (index: number, field: keyof FormData['items'][0], value: any) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setData('items', newItems);
    };

    const calculateTotal = () => {
        return data.items.reduce((sum, item) => sum + item.qty * Number(item.estimated_price), 0);
    };

    const toggleUsulanItem = (id: number) => {
        setSelectedUsulanItems((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
    };

    // Filter out already selected usulan items
    const availableToSelect = availableItems?.filter((item) => !data.items.some((i) => i.source_usulan_pengadaan_item_ids.includes(item.id))) || [];
    const selectedAvailableItems = availableToSelect.filter((item) => selectedUsulanItems.includes(item.id));
    const selectedUnits = [...new Set(selectedAvailableItems.map((item) => item.unit))];
    const canMergeSelectedItems = selectedAvailableItems.length >= 2 && selectedUnits.length === 1;

    const handleSelectUsulanItems = () => {
        const newItems = selectedUsulanItems
            .map((id) => {
                const item = availableItems.find((i) => i.id === id);
                if (!item) return null;
                return {
                    usulan_pengadaan_item_id: item.id,
                    source_usulan_pengadaan_item_ids: [item.id],
                    nama_barang: item.nama_barang,
                    spesifikasi: item.spesifikasi || '',
                    qty: item.qty_approved || item.qty_requested,
                    unit: item.unit,
                    estimated_price: Number(item.estimated_price) || 0,
                    isMergedFromUsulan: false,
                };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);

        // Merge with existing items
        const existingUsulanIds = data.items.flatMap((item) => item.source_usulan_pengadaan_item_ids);
        const newUniqueItems = newItems.filter((i) => !i.source_usulan_pengadaan_item_ids.some((sourceId) => existingUsulanIds.includes(sourceId)));

        setData('items', [...data.items, ...newUniqueItems]);
        setShowSelectDialog(false);
        setSelectedUsulanItems([]);
        toast.success(`${newUniqueItems.length} item ditambahkan dari usulan`);
    };

    const openMergeDialog = () => {
        if (selectedAvailableItems.length < 2) {
            toast.error('Pilih minimal 2 item usulan untuk digabung');
            return;
        }

        if (selectedUnits.length !== 1) {
            toast.error('Item usulan yang digabung harus memiliki satuan yang sama');
            return;
        }

        const baseItem = selectedAvailableItems[0];
        setMergeBaseUsulanId(baseItem.id);
        setMergeDraft({
            nama_barang: baseItem.nama_barang,
            spesifikasi: baseItem.spesifikasi || '',
            estimated_price: Number(baseItem.estimated_price) || 0,
        });
        setShowMergeDialog(true);
    };

    const handleMergeBaseChange = (value: string) => {
        const baseId = Number(value);
        const baseItem = selectedAvailableItems.find((item) => item.id === baseId);
        if (!baseItem) return;

        setMergeBaseUsulanId(baseId);
        setMergeDraft({
            nama_barang: baseItem.nama_barang,
            spesifikasi: baseItem.spesifikasi || '',
            estimated_price: Number(baseItem.estimated_price) || 0,
        });
    };

    const handleMergeSelectedUsulanItems = () => {
        if (!canMergeSelectedItems || !mergeBaseUsulanId) {
            toast.error('Item usulan yang dipilih belum bisa digabung');
            return;
        }

        setData('items', [
            ...data.items,
            {
                usulan_pengadaan_item_id: mergeBaseUsulanId,
                source_usulan_pengadaan_item_ids: selectedAvailableItems.map((item) => item.id),
                nama_barang: mergeDraft.nama_barang,
                spesifikasi: mergeDraft.spesifikasi,
                qty: selectedAvailableItems.reduce((sum, item) => sum + (item.qty_approved || item.qty_requested), 0),
                unit: selectedUnits[0],
                estimated_price: Number(mergeDraft.estimated_price) || 0,
                isMergedFromUsulan: true,
            },
        ]);

        setSelectedUsulanItems([]);
        setShowMergeDialog(false);
        setShowSelectDialog(false);
        toast.success('Item usulan berhasil digabung menjadi 1 baris');
    };

    const handleSave = (e: FormEvent) => {
        e.preventDefault();

        put(route('perencanaan.pengadaan.update', perencanaan.hash_id), {
            preserveState: true,
            onSuccess: () => {
                toast.success('Perencanaan berhasil diperbarui');
                setIsEditing(false);
            },
            onError: () => {
                toast.error('Gagal memperbarui perencanaan');
            },
        });
    };

    const handleSubmit = () => {
        router.post(
            route('perencanaan.pengadaan.submit', perencanaan.hash_id),
            {},
            {
                onSuccess: () => toast.success('Perencanaan berhasil diajukan ke PPK'),
                onError: () => toast.error('Gagal mengajukan perencanaan'),
            },
        );
    };

    const handleDelete = () => {
        setDeleting(true);
        router.delete(route('perencanaan.pengadaan.destroy', perencanaan.hash_id), {
            onSuccess: () => {
                toast.success('Perencanaan berhasil dihapus');
            },
            onError: () => {
                toast.error('Gagal menghapus perencanaan');
            },
            onFinish: () => {
                setDeleting(false);
                setDeleteDialog(false);
            },
        });
    };

    const handleCancel = () => {
        router.post(
            route('perencanaan.pengadaan.cancel', perencanaan.hash_id),
            {},
            {
                onSuccess: () => {
                    toast.success('Perencanaan berhasil dibatalkan');
                    setCancelDialog(false);
                },
                onError: () => toast.error('Gagal membatalkan perencanaan'),
            },
        );
    };

    const handleReopen = () => {
        router.post(
            route('perencanaan.pengadaan.reopen', perencanaan.hash_id),
            {},
            {
                onSuccess: () => toast.success('Perencanaan dibuka kembali untuk diperbaiki'),
                onError: () => toast.error('Gagal membuka ulang perencanaan'),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={perencanaan.judul} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="mb-2 cursor-pointer"
                            onClick={() => router.get(route('perencanaan.pengadaan.index'))}
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Kembali
                        </Button>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-bold tracking-tight">{perencanaan.judul}</h1>
                            <Badge className={statusConfig.className}>
                                <StatusIcon className="mr-1 h-3 w-3" />
                                {statusConfig.label}
                            </Badge>
                        </div>
                        {perencanaan.deskripsi && <p className="mt-1 text-muted-foreground">{perencanaan.deskripsi}</p>}
                    </div>

                    <div className="flex gap-2">
                        {canEditStatus && !isEditing && (
                            <Button variant="outline" onClick={() => setIsEditing(true)} className="cursor-pointer">
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                            </Button>
                        )}
                        {canReopen && !isEditing && (
                            <Button variant="outline" onClick={handleReopen} className="cursor-pointer">
                                <RefreshCcw className="mr-2 h-4 w-4" />
                                Perbaiki
                            </Button>
                        )}
                        {canSubmit && !isEditing && (
                            <Button onClick={handleSubmit} variant="default" className="cursor-pointer">
                                <Send className="mr-2 h-4 w-4" />
                                Ajukan ke PPK
                            </Button>
                        )}
                        {canContinueToPelaksanaan && !isEditing && (
                            <Button
                                onClick={() => router.get(`${route('pelaksanaan.pengadaan.create')}?perencanaan_id=${perencanaan.id}`)}
                                className="cursor-pointer"
                            >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Lanjutkan ke Pelaksanaan
                            </Button>
                        )}
                        {canCancel && !isEditing && (
                            <Button variant="outline" onClick={() => setCancelDialog(true)} className="cursor-pointer">
                                <Ban className="mr-2 h-4 w-4" />
                                Batalkan
                            </Button>
                        )}
                        {canDelete && !isEditing && (
                            <Button variant="destructive" onClick={() => setDeleteDialog(true)} className="cursor-pointer">
                                <Trash2 className="mr-2 h-4 w-4" />
                                Hapus
                            </Button>
                        )}
                    </div>
                </div>

                {/* Info Card */}
                <Card className="border-border/70 bg-card/80">
                    <CardHeader>
                        <CardTitle>Informasi Perencanaan</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
                            <div>
                                <span className="font-medium text-muted-foreground">Dibuat oleh:</span>
                                <p>{perencanaan.creator?.name || '-'}</p>
                            </div>
                            <div>
                                <span className="font-medium text-muted-foreground">Tanggal Dibuat:</span>
                                <p>{dayjs(perencanaan.created_at).format('DD MMMM YYYY HH:mm')}</p>
                            </div>
                            <div>
                                <span className="font-medium text-muted-foreground">Total Estimasi:</span>
                                <p className="text-lg font-semibold text-primary">{formatCurrency(perencanaan.total_estimated_value)}</p>
                            </div>
                            {perencanaan.approver && (
                                <>
                                    <div>
                                        <span className="font-medium text-muted-foreground">Direview oleh:</span>
                                        <p>{perencanaan.approver.name}</p>
                                    </div>
                                    <div>
                                        <span className="font-medium text-muted-foreground">Tanggal Review:</span>
                                        <p>{perencanaan.approved_at ? dayjs(perencanaan.approved_at).format('DD MMMM YYYY HH:mm') : '-'}</p>
                                    </div>
                                </>
                            )}
                        </div>

                        {perencanaan.catatan_ppk && (
                            <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className="mt-0.5 h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                                    <div>
                                        <p className="font-medium text-yellow-800 dark:text-yellow-200">Catatan dari PPK:</p>
                                        <p className="text-yellow-700 dark:text-yellow-300">{perencanaan.catatan_ppk}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Items Card */}
                <form onSubmit={handleSave}>
                    <Card className="border-border/70 bg-card/80">
                        <CardHeader className="space-y-0">
                            <CardTitle>Daftar Item ({data.items.length})</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {isEditing ? (
                                <>
                                    <div className="space-y-2">
                                        <Label>Judul Perencanaan</Label>
                                        <Input value={data.judul} onChange={(e) => setData('judul', e.target.value)} />
                                        {errors.judul && <p className="text-sm text-red-500">{errors.judul}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Deskripsi</Label>
                                        <Textarea value={data.deskripsi} onChange={(e) => setData('deskripsi', e.target.value)} rows={2} />
                                    </div>

                                    {data.items.map((item, index) => (
                                        <Card key={index} className="border-2 border-border/70 bg-card/60">
                                            <CardContent className="pt-6">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1 space-y-4">
                                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                            <div className="space-y-2">
                                                                <Label>Nama Barang</Label>
                                                                <Input
                                                                    value={item.nama_barang}
                                                                    onChange={(e) => updateItem(index, 'nama_barang', e.target.value)}
                                                                />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label>Satuan</Label>
                                                                {item.source_usulan_pengadaan_item_ids.length > 0 ? (
                                                                    <Input value={item.unit} disabled />
                                                                ) : (
                                                                    <Select
                                                                        value={item.unit}
                                                                        onValueChange={(value) => updateItem(index, 'unit', value)}
                                                                    >
                                                                        <SelectTrigger className="bg-background/80">
                                                                            <SelectValue placeholder="-- Pilih Satuan --" />
                                                                        </SelectTrigger>
                                                                        <SelectContent>
                                                                            <SelectItem value="buah">Buah</SelectItem>
                                                                            <SelectItem value="pak">Pak</SelectItem>
                                                                            <SelectItem value="rim">Rim</SelectItem>
                                                                            <SelectItem value="lusin">Lusin</SelectItem>
                                                                            <SelectItem value="kotak">Kotak</SelectItem>
                                                                        </SelectContent>
                                                                    </Select>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className="space-y-2">
                                                            <Label>Spesifikasi</Label>
                                                            <Textarea
                                                                value={item.spesifikasi}
                                                                onChange={(e) => updateItem(index, 'spesifikasi', e.target.value)}
                                                                rows={4}
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                                            <div className="space-y-2">
                                                                <Label>Jumlah</Label>
                                                                <Input
                                                                    type="number"
                                                                    min="1"
                                                                    value={item.qty}
                                                                    onChange={(e) => updateItem(index, 'qty', parseInt(e.target.value) || 1)}
                                                                    disabled={!!item.isMergedFromUsulan}
                                                                />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label>Estimasi Harga Satuan</Label>
                                                                <CurrencyInput
                                                                    value={item.estimated_price}
                                                                    onChange={(value) => updateItem(index, 'estimated_price', value)}
                                                                />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label>Total</Label>
                                                                <div className="rounded-md bg-muted px-3 py-2 font-medium">
                                                                    {formatCurrency(item.qty * Number(item.estimated_price))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {data.items.length > 1 && (
                                                        <Button
                                                            type="button"
                                                            variant="destructive"
                                                            size="icon"
                                                            onClick={() => removeItem(index)}
                                                            className="cursor-pointer"
                                                        >
                                                            <Minus className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}

                                    <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                                        <span className="text-lg font-semibold">Total Estimasi:</span>
                                        <span className="text-2xl font-bold text-primary">{formatCurrency(calculateTotal())}</span>
                                    </div>

                                    <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
                                        {availableToSelect.length > 0 && (
                                            <Button
                                                type="button"
                                                onClick={() => setShowSelectDialog(true)}
                                                size="sm"
                                                variant="outline"
                                                className="cursor-pointer"
                                            >
                                                <Package className="mr-2 h-4 w-4" />
                                                Pilih dari Usulan ({availableToSelect.length})
                                            </Button>
                                        )}
                                        <Button type="button" onClick={addItem} size="sm" variant="outline" className="cursor-pointer">
                                            <Plus className="mr-2 h-4 w-4" />
                                            Tambah Item Baru
                                        </Button>
                                    </div>

                                    <div className="flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setData(buildFormState(perencanaan));
                                                setIsEditing(false);
                                            }}
                                            className="cursor-pointer"
                                        >
                                            Batal
                                        </Button>
                                        <Button type="submit" disabled={processing} className="cursor-pointer">
                                            <Save className="mr-2 h-4 w-4" />
                                            {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="divide-y">
                                        {perencanaan.items.map((item, _index) => (
                                            <div key={item.id} className="flex items-center justify-between py-4 first:pt-0 last:pb-0">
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
                                                    {item.spesifikasi && (
                                                        <p className="text-sm whitespace-pre-wrap text-muted-foreground">{item.spesifikasi}</p>
                                                    )}
                                                    <div className="mt-1 flex gap-4 text-sm text-muted-foreground">
                                                        <span>
                                                            Qty: {item.qty} {item.unit}
                                                        </span>
                                                        <span>Harga: {formatCurrency(Number(item.estimated_price))}</span>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold">{formatCurrency(Number(item.total_estimated_price))}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                                        <span className="text-lg font-semibold">Total Estimasi:</span>
                                        <span className="text-2xl font-bold text-primary">{formatCurrency(perencanaan.total_estimated_value)}</span>
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>
                </form>
            </div>

            {/* Delete Dialog */}
            <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Perencanaan?</DialogTitle>
                        <DialogDescription>
                            Perencanaan yang dihapus tidak dapat dikembalikan. Apakah Anda yakin ingin menghapus perencanaan ini?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteDialog(false)} disabled={deleting} className="cursor-pointer">
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting} className="cursor-pointer">
                            {deleting ? 'Menghapus...' : 'Hapus'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Cancel Dialog */}
            <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Batalkan Perencanaan?</DialogTitle>
                        <DialogDescription>
                            Perencanaan yang dibatalkan akan disimpan dengan status "Dibatalkan" dan tidak dapat dilanjutkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCancelDialog(false)} className="cursor-pointer">
                            Kembali
                        </Button>
                        <Button variant="destructive" onClick={handleCancel} className="cursor-pointer">
                            <Ban className="mr-2 h-4 w-4" />
                            Batalkan Perencanaan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Select from Usulan Dialog */}
            <Dialog open={showSelectDialog} onOpenChange={setShowSelectDialog}>
                <DialogContent className="max-h-[80vh] max-w-4xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Pilih Item dari Usulan yang Disetujui</DialogTitle>
                        <DialogDescription>Pilih satu atau lebih item dari usulan pengadaan yang sudah disetujui PPK</DialogDescription>
                    </DialogHeader>

                    {availableToSelect.length === 0 ? (
                        <div className="py-8 text-center text-muted-foreground">
                            <Package className="mx-auto mb-4 h-12 w-12" />
                            <p>Tidak ada item usulan yang tersedia</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {availableToSelect.map((item) => (
                                <Card
                                    key={item.id}
                                    className={`cursor-pointer border-2 border-border/70 transition-colors hover:bg-accent/60 dark:hover:bg-accent/40 ${selectedUsulanItems.includes(item.id) ? 'border-primary bg-primary/10 dark:bg-primary/20' : ''}`}
                                    onClick={() => toggleUsulanItem(item.id)}
                                >
                                    <CardContent className="p-4">
                                        <div className="flex items-start gap-4">
                                            <Checkbox
                                                checked={selectedUsulanItems.includes(item.id)}
                                                onCheckedChange={() => toggleUsulanItem(item.id)}
                                            />
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                                                    <span className="font-semibold">{item.nama_barang}</span>
                                                    <Badge variant="outline">{item.usulan_pengadaan.judul}</Badge>
                                                </div>
                                                {item.spesifikasi && (
                                                    <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{item.spesifikasi}</p>
                                                )}
                                                <div className="mt-2 flex gap-4 text-sm text-muted-foreground">
                                                    <span>
                                                        Qty: {item.qty_approved || item.qty_requested} {item.unit}
                                                    </span>
                                                    <span>Harga: {formatCurrency(Number(item.estimated_price))}</span>
                                                    <span>Pengusul: {item.usulan_pengadaan.user.name}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowSelectDialog(false)} className="cursor-pointer">
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={openMergeDialog}
                            disabled={!canMergeSelectedItems}
                            className="cursor-pointer"
                        >
                            Gabungkan Jadi 1 Baris
                        </Button>
                        <Button onClick={handleSelectUsulanItems} disabled={selectedUsulanItems.length === 0} className="cursor-pointer">
                            <Check className="mr-2 h-4 w-4" />
                            Tambahkan {selectedUsulanItems.length} Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={showMergeDialog} onOpenChange={setShowMergeDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Gabungkan Item Usulan</DialogTitle>
                        <DialogDescription>
                            Item yang dipilih akan digabung menjadi satu baris. Nama barang dan spesifikasi dapat dipilih lalu disesuaikan kembali.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                            <p>
                                <strong>Total Jumlah:</strong>{' '}
                                {selectedAvailableItems.reduce((sum, item) => sum + (item.qty_approved || item.qty_requested), 0)}{' '}
                                {selectedUnits[0] || '-'}
                            </p>
                            <p>
                                <strong>Item Digabung:</strong> {selectedAvailableItems.length}
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label>Ambil Nama & Spesifikasi Dasar Dari</Label>
                            <Select value={String(mergeBaseUsulanId ?? '')} onValueChange={handleMergeBaseChange}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Pilih item dasar" />
                                </SelectTrigger>
                                <SelectContent>
                                    {selectedAvailableItems.map((item) => (
                                        <SelectItem key={item.id} value={String(item.id)}>
                                            {item.nama_barang}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Nama Barang</Label>
                            <Input
                                value={mergeDraft.nama_barang}
                                onChange={(e) => setMergeDraft((prev) => ({ ...prev, nama_barang: e.target.value }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Spesifikasi</Label>
                            <Textarea
                                value={mergeDraft.spesifikasi}
                                onChange={(e) => setMergeDraft((prev) => ({ ...prev, spesifikasi: e.target.value }))}
                                rows={4}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMergeDialog(false)} className="cursor-pointer">
                            Batal
                        </Button>
                        <Button onClick={handleMergeSelectedUsulanItems} className="cursor-pointer">
                            Gabungkan Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
