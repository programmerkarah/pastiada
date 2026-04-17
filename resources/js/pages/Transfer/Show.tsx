import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, Check, ChevronsUpDown, Search, Send } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Transfer Stok', href: '/transfer-stok' },
    { title: 'Detail Transfer', href: '#' },
];

type TransferStatus = 'pending' | 'verified' | 'rejected';

interface ExistingPersediaan {
    id_barang: number;
    nama_barang: string;
    merk: string;
    kategori: string;
    satuan: string;
    stok_tersedia: number;
}

interface TransferItem {
    id: number;
    pelaksanaan_pengadaan_item_id: number;
    persediaan_id?: number | null;
    nama_barang: string;
    merk?: string | null;
    jenis?: string | null;
    qty: number;
    unit: string;
    keterangan?: string | null;
}

interface Transfer {
    id: number;
    status: TransferStatus;
    submitted_at?: string | null;
    verified_at?: string | null;
    catatan_verifikator?: string | null;
    keterangan?: string | null;
    created_at: string;
    pelaksanaan_pengadaan: {
        id: number;
        perencanaan_pengadaan?: {
            judul: string;
        };
    };
    creator?: {
        name: string;
    };
    verifier?: {
        name: string;
    };
    items: TransferItem[];
}

interface TransferShowProps extends PageProps {
    transfer: Transfer;
    existingPersediaan: ExistingPersediaan[];
    canMap: boolean;
    isSubmittedToVerifier: boolean;
}

interface FormItem {
    pelaksanaan_pengadaan_item_id: number;
    persediaan_id: number | null;
    nama_barang: string;
    merk: string;
    jenis: string;
    qty: number;
    unit: string;
    keterangan: string;
}

const statusConfig: Record<TransferStatus, { label: string; className: string }> = {
    pending: {
        label: 'Draft / Menunggu Verifikasi',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    },
    verified: {
        label: 'Diverifikasi',
        className: 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300',
    },
    rejected: {
        label: 'Ditolak',
        className: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
    },
};

const NEW_ITEM_LABEL = 'Tambah sebagai barang baru';

export default function TransferShow({ transfer, existingPersediaan, canMap, isSubmittedToVerifier }: TransferShowProps) {
    const [keterangan, setKeterangan] = useState(transfer.keterangan ?? '');
    const [itemSearchQueries, setItemSearchQueries] = useState<Record<number, string>>({});
    const [openDropdownIndex, setOpenDropdownIndex] = useState<number | null>(null);
    const dropdownRefs = useRef<Array<HTMLDivElement | null>>([]);
    const [items, setItems] = useState<FormItem[]>(
        transfer.items.map((item) => ({
            pelaksanaan_pengadaan_item_id: item.pelaksanaan_pengadaan_item_id,
            persediaan_id: item.persediaan_id ?? null,
            nama_barang: item.nama_barang,
            merk: item.merk ?? '',
            jenis: item.jenis ?? '',
            qty: item.qty,
            unit: item.unit,
            keterangan: item.keterangan ?? '',
        })),
    );

    const isReadOnly = !canMap;
    const mappedToExistingCount = useMemo(() => items.filter((item) => item.persediaan_id !== null).length, [items]);
    const newItemCount = items.length - mappedToExistingCount;
    const categoryOptions = useMemo(() => {
        const categories = new Set<string>();

        existingPersediaan.forEach((persediaan) => {
            if (persediaan.kategori) {
                categories.add(persediaan.kategori);
            }
        });

        items.forEach((item) => {
            if (item.jenis) {
                categories.add(item.jenis);
            }
        });

        return Array.from(categories).sort((a, b) => a.localeCompare(b, 'id'));
    }, [existingPersediaan, items]);

    const validationError = useMemo(() => {
        if (!canMap) {
            return null;
        }

        for (const item of items) {
            if (!item.persediaan_id && (!item.nama_barang || !item.jenis)) {
                return 'Untuk barang baru, nama barang dan kategori harus diisi.';
            }
        }

        return null;
    }, [canMap, items]);

    const setItemField = (index: number, field: keyof FormItem, value: string | number | null) => {
        setItems((previous) => previous.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)));
    };

    const setItemSearchQuery = (index: number, value: string) => {
        setItemSearchQueries((previous) => ({
            ...previous,
            [index]: value,
        }));
    };

    const getPersediaanOptionLabel = (persediaan: ExistingPersediaan) =>
        `${persediaan.nama_barang} - ${persediaan.merk} - ${persediaan.kategori} (Stok: ${persediaan.stok_tersedia})`;

    const getSelectedPersediaanLabel = (selectedPersediaanId: number | null) => {
        if (!selectedPersediaanId) {
            return NEW_ITEM_LABEL;
        }

        const selectedPersediaan = existingPersediaan.find((persediaan) => persediaan.id_barang === selectedPersediaanId);

        return selectedPersediaan ? getPersediaanOptionLabel(selectedPersediaan) : NEW_ITEM_LABEL;
    };

    const getFilteredPersediaan = (index: number) => {
        const query = itemSearchQueries[index]?.trim().toLowerCase();

        if (!query) {
            return existingPersediaan;
        }

        const filtered = existingPersediaan.filter((persediaan) => {
            const haystack = [persediaan.nama_barang, persediaan.merk, persediaan.kategori, persediaan.satuan]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return haystack.includes(query);
        });

        return filtered;
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (openDropdownIndex === null) {
                return;
            }

            const activeContainer = dropdownRefs.current[openDropdownIndex];
            if (activeContainer && !activeContainer.contains(event.target as Node)) {
                setOpenDropdownIndex(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [openDropdownIndex]);

    const handleSelectPersediaan = (index: number, value: string) => {
        if (value === 'new') {
            setItems((previous) => previous.map((item, itemIndex) => (itemIndex === index ? { ...item, persediaan_id: null } : item)));
            setItemSearchQuery(index, '');
            return;
        }

        const selectedPersediaan = existingPersediaan.find((persediaan) => String(persediaan.id_barang) === value);
        if (!selectedPersediaan) {
            return;
        }

        setItems((previous) =>
            previous.map((item, itemIndex) =>
                itemIndex === index
                    ? {
                          ...item,
                          persediaan_id: selectedPersediaan.id_barang,
                          nama_barang: selectedPersediaan.nama_barang,
                          merk: selectedPersediaan.merk ?? '',
                          jenis: selectedPersediaan.kategori ?? '',
                          unit: selectedPersediaan.satuan ?? item.unit,
                      }
                    : item,
            ),
        );
        setItemSearchQuery(index, '');
    };

    const submit = (submitForVerification: boolean) => {
        if (validationError) {
            return;
        }

        const payloadItems = items.map((item) => ({
            pelaksanaan_pengadaan_item_id: item.pelaksanaan_pengadaan_item_id,
            persediaan_id: item.persediaan_id,
            nama_barang: item.nama_barang,
            merk: item.merk,
            jenis: item.jenis,
            qty: item.qty,
            unit: item.unit,
            keterangan: item.keterangan,
        }));

        router.put(route('transfer.stok.update', transfer.id), {
            keterangan,
            submit_for_verification: submitForVerification,
            items: payloadItems,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Transfer Stok #${transfer.id}`} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:flex-row md:items-start md:justify-between md:p-6">
                    <div className="flex items-start gap-3">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('transfer.stok.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Transfer Stok #{transfer.id}</h1>
                            <p className="mt-1 text-muted-foreground">
                                {transfer.pelaksanaan_pengadaan?.perencanaan_pengadaan?.judul ?? `Pengadaan #${transfer.pelaksanaan_pengadaan.id}`}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                                <Badge className={statusConfig[transfer.status].className}>{statusConfig[transfer.status].label}</Badge>
                                <span>Dibuat {dayjs(transfer.created_at).format('DD MMM YYYY HH:mm')}</span>
                                {transfer.submitted_at && <span>Dikirim {dayjs(transfer.submitted_at).format('DD MMM YYYY HH:mm')}</span>}
                            </div>
                        </div>
                    </div>

                    <div className="text-right text-sm text-muted-foreground">
                        <p>Pemohon: {transfer.creator?.name ?? '-'}</p>
                        <p>Verifikator: {transfer.verifier?.name ?? '-'}</p>
                    </div>
                </div>

                {transfer.catatan_verifikator && (
                    <Card className="border-red-300/60 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/20">
                        <CardContent className="pt-6">
                            <p className="font-semibold text-red-700 dark:text-red-300">Catatan Verifikator</p>
                            <p className="mt-1 text-sm text-red-700/90 dark:text-red-200">{transfer.catatan_verifikator}</p>
                        </CardContent>
                    </Card>
                )}

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <CardTitle>Catatan Usulan Transfer</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            value={keterangan}
                            onChange={(event) => setKeterangan(event.target.value)}
                            rows={3}
                            disabled={isReadOnly}
                            placeholder="Catatan tambahan untuk operator/verifikator"
                        />
                    </CardContent>
                </Card>

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <CardTitle>Mapping Barang ke Persediaan</CardTitle>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <Badge variant="secondary">Total Item: {items.length}</Badge>
                                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                                    Mapping Existing: {mappedToExistingCount}
                                </Badge>
                                <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                                    Barang Baru: {newItemCount}
                                </Badge>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {items.map((item, index) => (
                            <div
                                key={`${item.pelaksanaan_pengadaan_item_id}-${index}`}
                                className="space-y-4 rounded-xl border border-border/70 bg-background/40 p-4 shadow-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                                    <p className="text-sm font-semibold text-foreground">Item #{index + 1}</p>
                                    <Badge
                                        className={
                                            item.persediaan_id
                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                : 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                        }
                                    >
                                        {item.persediaan_id ? 'Mapping ke existing' : 'Tambah barang baru'}
                                    </Badge>
                                </div>

                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>Barang Persediaan Tujuan</Label>
                                        <div
                                            className="relative"
                                            ref={(element) => {
                                                dropdownRefs.current[index] = element;
                                            }}
                                        >
                                            <Button
                                                type="button"
                                                variant="outline"
                                                role="combobox"
                                                aria-expanded={openDropdownIndex === index}
                                                className="h-10 w-full justify-between px-3 text-left font-normal"
                                                onClick={() => {
                                                    if (isReadOnly) {
                                                        return;
                                                    }

                                                    setOpenDropdownIndex((previous) => (previous === index ? null : index));
                                                    setItemSearchQuery(index, '');
                                                }}
                                                disabled={isReadOnly}
                                            >
                                                <span className="truncate">{getSelectedPersediaanLabel(item.persediaan_id)}</span>
                                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
                                            </Button>

                                            {openDropdownIndex === index && (
                                                <div className="absolute z-30 mt-2 w-full rounded-md border border-border bg-popover shadow-xl">
                                                    <div className="border-b border-border p-2">
                                                        <div className="relative">
                                                            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
                                                            <Input
                                                                value={itemSearchQueries[index] ?? ''}
                                                                onChange={(event) => setItemSearchQuery(index, event.target.value)}
                                                                placeholder="Cari nama/merk/kategori barang..."
                                                                className="h-9 pl-8"
                                                                autoFocus
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="max-h-72 overflow-y-auto p-1">
                                                        <button
                                                            type="button"
                                                            className="flex w-full items-center justify-between rounded-sm px-2 py-2 text-left text-sm hover:bg-accent"
                                                            onClick={() => {
                                                                handleSelectPersediaan(index, 'new');
                                                                setOpenDropdownIndex(null);
                                                            }}
                                                        >
                                                            <span className="truncate">{NEW_ITEM_LABEL}</span>
                                                            {item.persediaan_id === null ? <Check className="h-4 w-4 text-primary" /> : null}
                                                        </button>

                                                        {getFilteredPersediaan(index).map((persediaan) => (
                                                            <button
                                                                key={persediaan.id_barang}
                                                                type="button"
                                                                className="flex w-full items-center justify-between rounded-sm px-2 py-2 text-left text-sm hover:bg-accent"
                                                                onClick={() => {
                                                                    handleSelectPersediaan(index, String(persediaan.id_barang));
                                                                    setOpenDropdownIndex(null);
                                                                }}
                                                            >
                                                                <span className="truncate">{getPersediaanOptionLabel(persediaan)}</span>
                                                                {item.persediaan_id === persediaan.id_barang ? (
                                                                    <Check className="h-4 w-4 text-primary" />
                                                                ) : null}
                                                            </button>
                                                        ))}

                                                        {itemSearchQueries[index] && getFilteredPersediaan(index).length === 0 ? (
                                                            <p className="px-2 py-2 text-sm text-muted-foreground">Tidak ada hasil pencarian.</p>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Nama Barang</Label>
                                        <Input
                                            value={item.nama_barang}
                                            onChange={(event) => setItemField(index, 'nama_barang', event.target.value)}
                                            disabled={isReadOnly || item.persediaan_id !== null}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                                    <div className="space-y-2">
                                        <Label>Merk</Label>
                                        <Input
                                            value={item.merk}
                                            onChange={(event) => setItemField(index, 'merk', event.target.value)}
                                            disabled={isReadOnly || item.persediaan_id !== null}
                                            placeholder="Opsional"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Kategori</Label>
                                        <Select
                                            value={item.jenis || '__none'}
                                            onValueChange={(value) => setItemField(index, 'jenis', value === '__none' ? '' : value)}
                                            disabled={isReadOnly || item.persediaan_id !== null}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih kategori" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none">Pilih kategori</SelectItem>
                                                {categoryOptions.map((category) => (
                                                    <SelectItem key={category} value={category}>
                                                        {category}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Jumlah Transfer</Label>
                                        <Input value={item.qty} readOnly disabled />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Satuan</Label>
                                        <Input value={item.unit} readOnly disabled />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Keterangan Item</Label>
                                    <Textarea
                                        value={item.keterangan}
                                        onChange={(event) => setItemField(index, 'keterangan', event.target.value)}
                                        disabled={isReadOnly}
                                        rows={4}
                                        className="min-h-28"
                                    />
                                </div>
                            </div>
                        ))}

                        {validationError && <p className="text-sm text-red-600 dark:text-red-400">{validationError}</p>}

                        {canMap && (
                            <div className="sticky bottom-0 z-10 -mx-2 flex flex-wrap gap-2 rounded-t-lg border-t border-border/70 bg-background/95 px-2 pt-4 pb-2 backdrop-blur">
                                <Button
                                    variant="outline"
                                    onClick={() => submit(false)}
                                    className="cursor-pointer"
                                    disabled={Boolean(validationError)}
                                >
                                    Simpan Draft Mapping
                                </Button>
                                <Button onClick={() => submit(true)} className="cursor-pointer" disabled={Boolean(validationError)}>
                                    <Send className="mr-2 h-4 w-4" />
                                    Kirim ke Verifikator
                                </Button>
                            </div>
                        )}

                        {!canMap && isSubmittedToVerifier && (
                            <p className="text-sm text-muted-foreground">Usulan sudah dikirim ke verifikator. Menunggu hasil verifikasi.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
