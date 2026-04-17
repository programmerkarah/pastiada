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
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Minus, Package, Plus, Save, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Perencanaan Pengadaan', href: '/perencanaan-pengadaan' },
    { title: 'Buat Perencanaan Baru', href: '/perencanaan-pengadaan/create' },
];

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

interface PerencanaanItem {
    usulan_pengadaan_item_id?: number;
    source_usulan_pengadaan_item_ids: number[];
    nama_barang: string;
    spesifikasi: string;
    qty: number | string;
    unit: string;
    estimated_price: number;
    isFromUsulan: boolean;
    isMergedFromUsulan: boolean;
}

interface CreateProps extends PageProps {
    availableItems: AvailableItem[];
}

type FormData = {
    judul: string;
    deskripsi: string;
    items: PerencanaanItem[];
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function CreatePerencanaan({ availableItems }: CreateProps) {
    const { data, setData, post, processing, errors } = useForm<FormData>({
        judul: '',
        deskripsi: '',
        items: [],
    });

    const [selectedUsulanItems, setSelectedUsulanItems] = useState<number[]>([]);
    const [showSelectDialog, setShowSelectDialog] = useState(false);
    const [showMergeDialog, setShowMergeDialog] = useState(false);
    const [showAddManualDialog, setShowAddManualDialog] = useState(false);
    const [mergeBaseUsulanId, setMergeBaseUsulanId] = useState<number | null>(null);
    const [mergeDraft, setMergeDraft] = useState({
        nama_barang: '',
        spesifikasi: '',
        estimated_price: 0,
    });
    const [manualItem, setManualItem] = useState<Omit<PerencanaanItem, 'isFromUsulan'>>({
        nama_barang: '',
        spesifikasi: '',
        qty: '',
        unit: '',
        estimated_price: 0,
        source_usulan_pengadaan_item_ids: [],
        isMergedFromUsulan: false,
    });

    // State for satuan combobox (editable dropdown with database options)
    const [satuanOptions, setSatuanOptions] = useState<string[]>([]);
    const [satuanInput, setSatuanInput] = useState('');
    const [showSatuanDropdown, setShowSatuanDropdown] = useState(false);
    const satuanInputRef = useRef<HTMLDivElement>(null);

    // State for tracking unit inputs per item in the items list
    const [satuanInputsPerItem, setSatuanInputsPerItem] = useState<{ [key: number]: string }>({});
    const [showSatuanDropdownPerItem, setShowSatuanDropdownPerItem] = useState<number | null>(null);
    const satuanRefsPerItem = useRef<{ [key: number]: HTMLDivElement | null }>({});

    // Fetch satuan options from database on mount
    useEffect(() => {
        fetch(route('barang.satuan_list'))
            .then((res) => res.json())
            .then((opts) => {
                setSatuanOptions(opts);
            })
            .catch(() => {
                setSatuanOptions(['buah', 'pak', 'rim', 'lusin', 'kotak']);
            });
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (satuanInputRef.current && !satuanInputRef.current.contains(event.target as Node)) {
                setShowSatuanDropdown(false);
            }
            if (showSatuanDropdownPerItem !== null) {
                const ref = satuanRefsPerItem.current[showSatuanDropdownPerItem];
                if (ref && !ref.contains(event.target as Node)) {
                    setShowSatuanDropdownPerItem(null);
                }
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showSatuanDropdownPerItem]);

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
                    isFromUsulan: true,
                    isMergedFromUsulan: false,
                } as PerencanaanItem;
            })
            .filter((item): item is PerencanaanItem => item !== null);

        // Merge with existing items, avoiding duplicates
        const existingUsulanIds = data.items.flatMap((item) => item.source_usulan_pengadaan_item_ids);
        const newUniqueItems = newItems.filter((i) => !i.source_usulan_pengadaan_item_ids.some((sourceId) => existingUsulanIds.includes(sourceId)));

        setData('items', [...data.items, ...newUniqueItems]);
        setShowSelectDialog(false);
        setSelectedUsulanItems([]);
        toast.success(`${newUniqueItems.length} item ditambahkan dari usulan`);
    };

    const handleAddManualItem = () => {
        const effectiveUnit = satuanInput || manualItem.unit;
        if (!manualItem.nama_barang || !effectiveUnit || !manualItem.qty || Number(manualItem.qty) < 1) {
            toast.error('Lengkapi semua data item dengan benar. Jumlah minimal 1.');
            return;
        }

        const newItem: PerencanaanItem = {
            ...manualItem,
            unit: effectiveUnit,
            estimated_price: Number(manualItem.estimated_price),
            isFromUsulan: false,
        };

        setData('items', [...data.items, newItem]);
        setShowAddManualDialog(false);
        setSatuanInput('');
        setManualItem({
            nama_barang: '',
            spesifikasi: '',
            qty: '',
            unit: '',
            estimated_price: 0,
            source_usulan_pengadaan_item_ids: [],
            isMergedFromUsulan: false,
        });
        toast.success('Item manual berhasil ditambahkan');
    };

    const removeItem = (index: number) => {
        const newItems = data.items.filter((_, i) => i !== index);
        setData('items', newItems);
    };

    const updateItem = (index: number, field: keyof PerencanaanItem, value: any) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setData('items', newItems);
    };

    const calculateTotal = () => {
        return data.items.reduce((sum, item) => sum + Number(item.qty) * Number(item.estimated_price), 0);
    };

    const handleSaveDraft = (e: FormEvent) => {
        e.preventDefault();

        if (!data.judul) {
            toast.error('Judul perencanaan harus diisi');
            return;
        }

        if (data.items.length === 0) {
            toast.error('Minimal harus ada 1 item');
            return;
        }

        post(route('perencanaan.pengadaan.store'), {
            preserveState: true,
            onSuccess: () => {
                toast.success('Perencanaan berhasil disimpan sebagai draft');
            },
            onError: () => {
                toast.error('Gagal menyimpan perencanaan');
            },
        });
    };

    const toggleUsulanItem = (id: number) => {
        setSelectedUsulanItems((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
    };

    // Filter out already selected usulan items
    const availableToSelect = availableItems.filter((item) => !data.items.some((i) => i.source_usulan_pengadaan_item_ids.includes(item.id)));
    const selectedAvailableItems = availableToSelect.filter((item) => selectedUsulanItems.includes(item.id));
    const selectedUnits = [...new Set(selectedAvailableItems.map((item) => item.unit))];
    const canMergeSelectedItems = selectedAvailableItems.length >= 2 && selectedUnits.length === 1;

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

        const mergedItem: PerencanaanItem = {
            usulan_pengadaan_item_id: mergeBaseUsulanId,
            source_usulan_pengadaan_item_ids: selectedAvailableItems.map((item) => item.id),
            nama_barang: mergeDraft.nama_barang,
            spesifikasi: mergeDraft.spesifikasi,
            qty: selectedAvailableItems.reduce((sum, item) => sum + (item.qty_approved || item.qty_requested), 0),
            unit: selectedUnits[0],
            estimated_price: Number(mergeDraft.estimated_price) || 0,
            isFromUsulan: true,
            isMergedFromUsulan: true,
        };

        setData('items', [...data.items, mergedItem]);
        setSelectedUsulanItems([]);
        setShowMergeDialog(false);
        setShowSelectDialog(false);
        toast.success('Item usulan berhasil digabung menjadi 1 baris');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Perencanaan Pengadaan" />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Buat Perencanaan Pengadaan</h1>
                        <p className="mt-1 text-muted-foreground">
                            Buat perencanaan pengadaan dengan memilih usulan yang sudah disetujui atau menambahkan item baru
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSaveDraft} className="space-y-6">
                    <Card className="border-border/70 bg-card/80">
                        <CardHeader>
                            <CardTitle>Informasi Perencanaan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="judul">
                                    Judul Perencanaan <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="judul"
                                    value={data.judul}
                                    onChange={(e) => setData('judul', e.target.value)}
                                    placeholder="Contoh: Perencanaan Pengadaan Peralatan Kantor Q1 2026"
                                    className={errors.judul ? 'border-red-500' : ''}
                                />
                                {errors.judul && <p className="text-sm text-red-500">{errors.judul}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="deskripsi">Deskripsi</Label>
                                <Textarea
                                    id="deskripsi"
                                    value={data.deskripsi || ''}
                                    onChange={(e) => setData('deskripsi', e.target.value)}
                                    placeholder="Deskripsi perencanaan pengadaan (opsional)"
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 bg-card/80">
                        <CardHeader className="space-y-0">
                            <CardTitle>Daftar Item Pengadaan</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {data.items.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12 text-center">
                                    <Package className="mb-4 h-12 w-12 text-muted-foreground" />
                                    <h3 className="mb-2 text-lg font-semibold">Belum Ada Item</h3>
                                    <p className="mb-4 text-muted-foreground">Tambahkan item dari usulan yang sudah disetujui atau buat item baru</p>
                                    <div className="flex gap-2">
                                        {availableToSelect.length > 0 && (
                                            <Button
                                                type="button"
                                                onClick={() => setShowSelectDialog(true)}
                                                variant="outline"
                                                className="cursor-pointer"
                                            >
                                                <Package className="mr-2 h-4 w-4" />
                                                Pilih dari Usulan
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            onClick={() => setShowAddManualDialog(true)}
                                            variant="outline"
                                            className="cursor-pointer"
                                        >
                                            <Plus className="mr-2 h-4 w-4" />
                                            Tambah Item Baru
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {data.items.map((item, index) => (
                                        <Card key={index} className="border-2 border-border/70 bg-card/60">
                                            <CardContent className="pt-6">
                                                <div className="flex items-start justify-between gap-4">
                                                    <div className="flex-1 space-y-4">
                                                        <div className="flex items-center gap-2">
                                                            <Badge variant={item.isFromUsulan ? 'default' : 'secondary'}>
                                                                {item.isMergedFromUsulan
                                                                    ? `Gabungan ${item.source_usulan_pengadaan_item_ids?.length ?? 0} Usulan`
                                                                    : item.isFromUsulan
                                                                      ? 'Dari Usulan'
                                                                      : 'Item Baru'}
                                                            </Badge>
                                                        </div>

                                                        {item.isMergedFromUsulan || !item.isFromUsulan ? (
                                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                                <div className="space-y-2">
                                                                    <Label>Nama Barang</Label>
                                                                    <Input
                                                                        value={item.nama_barang}
                                                                        onChange={(e) => updateItem(index, 'nama_barang', e.target.value)}
                                                                    />
                                                                </div>
                                                                <div className="space-y-2 md:col-span-2">
                                                                    <Label>Spesifikasi</Label>
                                                                    <Textarea
                                                                        value={item.spesifikasi || ''}
                                                                        onChange={(e) => updateItem(index, 'spesifikasi', e.target.value)}
                                                                        rows={4}
                                                                    />
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <span className="text-lg font-semibold">{item.nama_barang}</span>
                                                                {item.spesifikasi && (
                                                                    <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                                                                        {item.spesifikasi}
                                                                    </p>
                                                                )}
                                                            </>
                                                        )}

                                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                                                            <div className="space-y-2">
                                                                <Label>Jumlah</Label>
                                                                <Input
                                                                    type="number"
                                                                    value={item.qty || ''}
                                                                    onChange={(e) =>
                                                                        updateItem(index, 'qty', e.target.value ? parseInt(e.target.value) : '')
                                                                    }
                                                                    placeholder="Contoh: 10"
                                                                    disabled={item.isMergedFromUsulan}
                                                                />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label>Satuan</Label>
                                                                {item.isFromUsulan ? (
                                                                    <Input value={item.unit} disabled />
                                                                ) : (
                                                                    <div
                                                                        className="relative"
                                                                        ref={(el) => {
                                                                            satuanRefsPerItem.current[index] = el;
                                                                        }}
                                                                    >
                                                                        <Input
                                                                            type="text"
                                                                            value={satuanInputsPerItem[index] ?? item.unit}
                                                                            onChange={(e) => {
                                                                                const value = e.target.value;
                                                                                setSatuanInputsPerItem((prev) => ({ ...prev, [index]: value }));
                                                                                updateItem(index, 'unit', value);
                                                                                setShowSatuanDropdownPerItem(index);
                                                                            }}
                                                                            onKeyDown={(e) => {
                                                                                const currentInput = satuanInputsPerItem[index] ?? '';
                                                                                if (
                                                                                    e.key === 'Enter' &&
                                                                                    currentInput &&
                                                                                    !satuanOptions.includes(currentInput)
                                                                                ) {
                                                                                    e.preventDefault();
                                                                                    setSatuanOptions((prev) => [...prev, currentInput]);
                                                                                    setShowSatuanDropdownPerItem(null);
                                                                                }
                                                                            }}
                                                                            onFocus={() => setShowSatuanDropdownPerItem(index)}
                                                                            placeholder="Ketik atau pilih satuan..."
                                                                            className="bg-background/80"
                                                                        />
                                                                        {showSatuanDropdownPerItem === index && (
                                                                            <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-popover shadow-lg">
                                                                                {satuanOptions
                                                                                    .filter((option) =>
                                                                                        option
                                                                                            .toLowerCase()
                                                                                            .includes(
                                                                                                (
                                                                                                    satuanInputsPerItem[index] ??
                                                                                                    item.unit ??
                                                                                                    ''
                                                                                                ).toLowerCase(),
                                                                                            ),
                                                                                    )
                                                                                    .map((option) => (
                                                                                        <button
                                                                                            key={option}
                                                                                            type="button"
                                                                                            className="flex w-full items-center px-3 py-2 text-left text-sm hover:bg-muted"
                                                                                            onClick={() => {
                                                                                                setSatuanInputsPerItem((prev) => ({
                                                                                                    ...prev,
                                                                                                    [index]: option,
                                                                                                }));
                                                                                                updateItem(index, 'unit', option);
                                                                                                setShowSatuanDropdownPerItem(null);
                                                                                            }}
                                                                                        >
                                                                                            {item.unit === option && (
                                                                                                <Check className="mr-2 h-4 w-4 text-primary" />
                                                                                            )}
                                                                                            <span
                                                                                                className={
                                                                                                    item.unit === option
                                                                                                        ? 'font-medium text-primary'
                                                                                                        : ''
                                                                                                }
                                                                                            >
                                                                                                {option}
                                                                                            </span>
                                                                                        </button>
                                                                                    ))}
                                                                                {(satuanInputsPerItem[index] ?? '') &&
                                                                                    !satuanOptions.includes(satuanInputsPerItem[index] ?? '') && (
                                                                                        <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                                                                                            Tekan Enter untuk menggunakan "
                                                                                            {satuanInputsPerItem[index]}" sebagai satuan baru
                                                                                        </div>
                                                                                    )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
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
                                                                    {formatCurrency(Number(item.qty) * Number(item.estimated_price))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="icon"
                                                        onClick={() => removeItem(index)}
                                                        className="cursor-pointer"
                                                    >
                                                        <Minus className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}

                                    <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                                        <span className="text-lg font-semibold">Total Estimasi:</span>
                                        <span className="text-2xl font-bold text-primary">{formatCurrency(calculateTotal())}</span>
                                    </div>
                                </div>
                            )}

                            <div className="mt-4 flex justify-end gap-2 border-t border-border/70 pt-4">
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
                                <Button
                                    type="button"
                                    onClick={() => setShowAddManualDialog(true)}
                                    size="sm"
                                    variant="outline"
                                    className="cursor-pointer"
                                >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Tambah Item Baru
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.get(route('perencanaan.pengadaan.index'))}
                            className="cursor-pointer"
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing || data.items.length === 0} className="cursor-pointer">
                            <Save className="mr-2 h-4 w-4" />
                            {processing ? 'Menyimpan...' : 'Simpan Draft'}
                        </Button>
                    </div>
                </form>
            </div>

            {/* Dialog: Select from Usulan Items */}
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
                                                <div className="flex items-center justify-between">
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

            {/* Dialog: Add Manual Item */}
            <Dialog
                open={showAddManualDialog}
                onOpenChange={(open) => {
                    if (!open) {
                        setSatuanInput('');
                        setManualItem({
                            nama_barang: '',
                            spesifikasi: '',
                            qty: '',
                            unit: '',
                            estimated_price: 0,
                            source_usulan_pengadaan_item_ids: [],
                            isMergedFromUsulan: false,
                        });
                    }
                    setShowAddManualDialog(open);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tambah Item Baru</DialogTitle>
                        <DialogDescription>Tambahkan item baru yang tidak ada dalam usulan pengadaan</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>
                                Nama Barang <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                value={manualItem.nama_barang}
                                onChange={(e) => setManualItem({ ...manualItem, nama_barang: e.target.value })}
                                placeholder="Contoh: Laptop Dell Latitude"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Spesifikasi</Label>
                            <Textarea
                                value={manualItem.spesifikasi}
                                onChange={(e) => setManualItem({ ...manualItem, spesifikasi: e.target.value })}
                                placeholder="Spesifikasi detail barang"
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>
                                    Jumlah <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    type="number"
                                    value={manualItem.qty || ''}
                                    onChange={(e) => setManualItem({ ...manualItem, qty: e.target.value ? parseInt(e.target.value) : '' })}
                                    placeholder="Contoh: 10"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>
                                    Satuan <span className="text-red-500">*</span>
                                </Label>
                                <div className="relative" ref={satuanInputRef}>
                                    <Input
                                        type="text"
                                        value={satuanInput || manualItem.unit}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            setSatuanInput(value);
                                            setManualItem({ ...manualItem, unit: value });
                                            setShowSatuanDropdown(true);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && satuanInput && !satuanOptions.includes(satuanInput)) {
                                                e.preventDefault();
                                                setSatuanOptions((prev) => [...prev, satuanInput]);
                                                setShowSatuanDropdown(false);
                                            }
                                        }}
                                        onFocus={() => setShowSatuanDropdown(true)}
                                        placeholder="Ketik atau pilih satuan..."
                                        className="bg-background/80"
                                    />
                                    {showSatuanDropdown && (
                                        <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-popover shadow-lg">
                                            {satuanOptions
                                                .filter((option) =>
                                                    option.toLowerCase().includes((satuanInput || manualItem.unit || '').toLowerCase()),
                                                )
                                                .map((option) => (
                                                    <button
                                                        key={option}
                                                        type="button"
                                                        className="flex w-full items-center px-3 py-2 text-left text-sm hover:bg-muted"
                                                        onClick={() => {
                                                            setSatuanInput(option);
                                                            setManualItem({ ...manualItem, unit: option });
                                                            setShowSatuanDropdown(false);
                                                        }}
                                                    >
                                                        {manualItem.unit === option && <Check className="mr-2 h-4 w-4 text-primary" />}
                                                        <span className={manualItem.unit === option ? 'font-medium text-primary' : ''}>{option}</span>
                                                    </button>
                                                ))}
                                            {satuanInput && !satuanOptions.includes(satuanInput) && (
                                                <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                                                    Tekan Enter untuk menggunakan "{satuanInput}" sebagai satuan baru
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label>Harga Estimasi per Unit</Label>
                            <CurrencyInput
                                value={manualItem.estimated_price}
                                onChange={(value) => setManualItem({ ...manualItem, estimated_price: value })}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAddManualDialog(false)} className="cursor-pointer">
                            <X className="mr-2 h-4 w-4" />
                            Batal
                        </Button>
                        <Button onClick={handleAddManualItem} className="cursor-pointer">
                            <Plus className="mr-2 h-4 w-4" />
                            Tambahkan Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
