import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Minus, Plus, Save, Send } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Usulan Pengadaan', href: '/usulan-pengadaan' },
    { title: 'Buat Usulan Baru', href: '/usulan-pengadaan/create' },
];

interface Item {
    nama_barang: string;
    qty_requested: number | string;
    unit: string;
    spesifikasi?: string;
}

type FormData = {
    judul: string;
    keterangan?: string;
    items: Item[];
    submit_immediately: boolean;
};

export default function CreateUsulanPengadaan() {
    const { data, setData, post, processing, errors, transform } = useForm<FormData>({
        judul: '',
        keterangan: '',
        items: [{ nama_barang: '', qty_requested: '', unit: '', spesifikasi: '' }],
        submit_immediately: false,
    });

    // State for satuan combobox (editable dropdown with database options)
    const [satuanOptions, setSatuanOptions] = useState<string[]>([]);
    const [satuanInputs, setSatuanInputs] = useState<{ [key: number]: string }>({});
    const [showSatuanDropdown, setShowSatuanDropdown] = useState<number | null>(null);
    const satuanRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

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
            if (showSatuanDropdown !== null) {
                const ref = satuanRefs.current[showSatuanDropdown];
                if (ref && !ref.contains(event.target as Node)) {
                    setShowSatuanDropdown(null);
                }
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showSatuanDropdown]);

    const addItem = () => {
        setData('items', [...data.items, { nama_barang: '', qty_requested: '', unit: '', spesifikasi: '' }]);
    };

    const removeItem = (index: number) => {
        if (data.items.length === 1) {
            toast.error('Minimal harus ada 1 item');
            return;
        }
        const newItems = data.items.filter((_, i) => i !== index);
        setData('items', newItems);
    };

    const updateItem = (index: number, field: keyof Item, value: any) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setData('items', newItems);
    };

    const handleSaveDraft = (e: FormEvent) => {
        e.preventDefault();

        transform((formData) => ({
            ...formData,
            submit_immediately: false,
        }));

        post(route('usulan.pengadaan.store'), {
            preserveState: true,
            onSuccess: () => {
                toast.success('Usulan berhasil disimpan sebagai draft');
            },
            onError: () => {
                toast.error('Gagal menyimpan usulan');
            },
        });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();

        if (data.items.some((item) => !item.nama_barang || !item.unit || !item.qty_requested || Number(item.qty_requested) < 1)) {
            toast.error('Lengkapi semua data item dengan benar. Jumlah minimal 1.');
            return;
        }

        transform((formData) => ({
            ...formData,
            submit_immediately: true,
        }));

        post(route('usulan.pengadaan.store'), {
            preserveState: true,
            onSuccess: () => {
                toast.success('Usulan berhasil diajukan ke PPK');
            },
            onError: () => {
                toast.error('Gagal mengajukan usulan');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Buat Usulan Pengadaan" />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Buat Usulan Pengadaan</h1>
                        <p className="mt-1 text-muted-foreground">Buat usulan pengadaan barang dan jasa untuk diajukan ke PPK</p>
                    </div>
                </div>

                <form onSubmit={handleSaveDraft} className="space-y-6">
                    <Card className="border-border/70 bg-card/80">
                        <CardHeader>
                            <CardTitle>Informasi Usulan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="judul">
                                    Judul Usulan <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="judul"
                                    value={data.judul}
                                    onChange={(e) => setData('judul', e.target.value)}
                                    placeholder="Contoh: Pengadaan Peralatan Kantor 2026"
                                    className={errors.judul ? 'border-red-500' : ''}
                                />
                                {errors.judul && <p className="text-sm text-red-500">{errors.judul}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="keterangan">Keterangan</Label>
                                <Textarea
                                    id="keterangan"
                                    value={data.keterangan || ''}
                                    onChange={(e) => setData('keterangan', e.target.value)}
                                    placeholder="Keterangan tambahan (opsional)"
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 bg-card/80">
                        <CardHeader className="space-y-0">
                            <CardTitle>Daftar Item yang Diusulkan</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {data.items.map((item, index) => (
                                <Card key={index} className="border-2 border-border/70 bg-card/60">
                                    <CardContent className="pt-6">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 space-y-4">
                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                    <div className="space-y-2">
                                                        <Label>
                                                            Nama Barang <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            value={item.nama_barang}
                                                            onChange={(e) => updateItem(index, 'nama_barang', e.target.value)}
                                                            placeholder="Contoh: Laptop Dell Latitude"
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label>
                                                            Satuan <span className="text-red-500">*</span>
                                                        </Label>
                                                        <div
                                                            className="relative"
                                                            ref={(el) => {
                                                                satuanRefs.current[index] = el;
                                                            }}
                                                        >
                                                            <Input
                                                                type="text"
                                                                value={satuanInputs[index] ?? item.unit}
                                                                onChange={(e) => {
                                                                    const value = e.target.value;
                                                                    setSatuanInputs((prev) => ({ ...prev, [index]: value }));
                                                                    updateItem(index, 'unit', value);
                                                                    setShowSatuanDropdown(index);
                                                                }}
                                                                onKeyDown={(e) => {
                                                                    const currentInput = satuanInputs[index] ?? '';
                                                                    if (e.key === 'Enter' && currentInput && !satuanOptions.includes(currentInput)) {
                                                                        e.preventDefault();
                                                                        setSatuanOptions((prev) => [...prev, currentInput]);
                                                                        setShowSatuanDropdown(null);
                                                                    }
                                                                }}
                                                                onFocus={() => setShowSatuanDropdown(index)}
                                                                placeholder="Ketik atau pilih satuan..."
                                                                className="bg-background/80"
                                                            />
                                                            {showSatuanDropdown === index && (
                                                                <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-border bg-popover shadow-lg">
                                                                    {satuanOptions
                                                                        .filter((option) =>
                                                                            option
                                                                                .toLowerCase()
                                                                                .includes((satuanInputs[index] ?? item.unit ?? '').toLowerCase()),
                                                                        )
                                                                        .map((option) => (
                                                                            <button
                                                                                key={option}
                                                                                type="button"
                                                                                className="flex w-full items-center px-3 py-2 text-left text-sm hover:bg-muted"
                                                                                onClick={() => {
                                                                                    setSatuanInputs((prev) => ({ ...prev, [index]: option }));
                                                                                    updateItem(index, 'unit', option);
                                                                                    setShowSatuanDropdown(null);
                                                                                }}
                                                                            >
                                                                                {item.unit === option && (
                                                                                    <Check className="mr-2 h-4 w-4 text-primary" />
                                                                                )}
                                                                                <span
                                                                                    className={item.unit === option ? 'font-medium text-primary' : ''}
                                                                                >
                                                                                    {option}
                                                                                </span>
                                                                            </button>
                                                                        ))}
                                                                    {(satuanInputs[index] ?? '') &&
                                                                        !satuanOptions.includes(satuanInputs[index] ?? '') && (
                                                                            <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                                                                                Tekan Enter untuk menggunakan "{satuanInputs[index]}" sebagai satuan
                                                                                baru
                                                                            </div>
                                                                        )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                    <div className="space-y-2">
                                                        <Label>
                                                            Jumlah <span className="text-red-500">*</span>
                                                        </Label>
                                                        <Input
                                                            type="number"
                                                            value={item.qty_requested || ''}
                                                            onChange={(e) =>
                                                                updateItem(index, 'qty_requested', e.target.value ? parseInt(e.target.value) : '')
                                                            }
                                                            placeholder="Contoh: 10"
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label>Spesifikasi Barang</Label>
                                                        <Textarea
                                                            value={item.spesifikasi || ''}
                                                            onChange={(e) => updateItem(index, 'spesifikasi', e.target.value)}
                                                            placeholder="Masukkan spesifikasi detail barang"
                                                            rows={3}
                                                        />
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

                            <div className="flex justify-end">
                                <Button type="button" onClick={addItem} size="sm" variant="outline" className="cursor-pointer">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Tambah Item
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.get(route('usulan.pengadaan.index'))}
                            className="cursor-pointer"
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing} className="cursor-pointer">
                            <Save className="mr-2 h-4 w-4" />
                            Simpan Draft
                        </Button>
                        <Button type="button" onClick={handleSubmit} disabled={processing} className="cursor-pointer">
                            <Send className="mr-2 h-4 w-4" />
                            Simpan & Ajukan
                        </Button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
