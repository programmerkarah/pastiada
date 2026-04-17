import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import DatePicker from '@/components/ui/date-picker';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle,
    Download,
    Edit,
    FileText,
    Minus,
    Phone,
    Plus,
    RefreshCcw,
    Save,
    ShoppingCart,
    Trash2,
    Truck,
    Upload,
    Users,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface PerencanaanItem {
    id: number;
    nama_barang: string;
    spesifikasi?: string;
    qty: number;
    unit: string;
    estimated_price: number;
}

interface PelaksanaanItem {
    id: number;
    qty: number;
    unit_price: number;
    total_price: number;
    qty_received: number;
    qty_tally_count: number;
    is_verified: boolean;
    perencanaan_pengadaan_item: PerencanaanItem;
}

interface PenawaranPenyedia {
    id: number;
    calon_penyedia_id: number;
    pelaksanaan_pengadaan_item_id: number;
    harga_penawaran: number | null;
    harga_negosiasi: number | null;
}

interface CalonPenyedia {
    id: number;
    nama: string;
    jenis_badan_usaha: string;
    nama_pemilik: string;
    npwp?: string;
    kontak: string;
    is_whatsapp: boolean;
    nomor_rekening?: string;
    status: 'kandidat' | 'negosiasi' | 'terpilih';
    penawaran: PenawaranPenyedia[];
}

interface Pelaksanaan {
    id: number;
    status: string;
    mode_pemilihan?: 'kompetitif' | 'tunggal' | null;
    tahap_pemilihan?: string | null;
    penyedia_name?: string;
    contract_number?: string;
    contract_date?: string;
    received_date?: string;
    total_value: number;
    keterangan?: string;
    verification_method?: 'system_tally' | 'manual';
    verification_document?: string;
    verification_completed_at?: string;
    control_sheet_printed_at?: string | null;
    created_at: string;
    perencanaan_pengadaan: {
        id: number;
        judul: string;
        deskripsi?: string;
        creator?: {
            name: string;
        };
    };
    creator: {
        name: string;
    };
    approver?: {
        name: string;
    };
    items: PelaksanaanItem[];
    calon_penyedia: CalonPenyedia[];
}

interface ShowProps extends PageProps {
    pelaksanaan: Pelaksanaan;
    canEdit: boolean;
    canAdvanceStatus: boolean;
    canManagePenyedia: boolean;
    canManageHandover: boolean;
    canContinueToTransfer: boolean;
    jenisBadanUsahaOptions: string[];
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    perencanaan: {
        label: 'Perencanaan',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        icon: FileText,
    },
    pemilihan_penyedia: {
        label: 'Pemilihan Penyedia',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        icon: ShoppingCart,
    },
    serah_terima: {
        label: 'Serah Terima',
        className: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300',
        icon: Truck,
    },
    completed: {
        label: 'Selesai',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        icon: CheckCircle,
    },
};

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function ShowPelaksanaan({
    pelaksanaan,
    canEdit,
    canAdvanceStatus,
    canManagePenyedia,
    canManageHandover,
    canContinueToTransfer,
    jenisBadanUsahaOptions,
}: ShowProps) {
    // existing state
    const [manualVerifyDialog, setManualVerifyDialog] = useState(false);
    const [verificationFile, setVerificationFile] = useState<File | null>(null);
    const [isMatchSelection, setIsMatchSelection] = useState<boolean | null>(null);
    const [submitting, setSubmitting] = useState(false);

    // pemilihan penyedia state
    const [initModeDialog, setInitModeDialog] = useState(false);
    const [selectedMode, setSelectedMode] = useState<'kompetitif' | 'tunggal'>('kompetitif');
    const [calonDialog, setCalonDialog] = useState(false);
    const [editingCalon, setEditingCalon] = useState<CalonPenyedia | null>(null);
    const [calonForm, setCalonForm] = useState({
        nama: '',
        jenis_badan_usaha: '',
        nama_pemilik: '',
        npwp: '',
        kontak: '',
        is_whatsapp: false,
        nomor_rekening: '',
    });
    const [calonErrors, setCalonErrors] = useState<Record<string, string>>({});
    const [penawaranValues, setPenawaranValues] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {};
        (pelaksanaan.calon_penyedia ?? []).forEach((c) =>
            c.penawaran.forEach((p) => {
                // store raw digits only; formatThousands is applied on render
                init[`${c.id}_${p.pelaksanaan_pengadaan_item_id}`] = p.harga_penawaran != null ? String(Math.round(Number(p.harga_penawaran))) : '';
            }),
        );
        return init;
    });
    const [negosiasiIds, setNegosiasiIds] = useState<number[]>(() =>
        (pelaksanaan.calon_penyedia ?? []).filter((c) => c.status === 'negosiasi').map((c) => c.id),
    );
    const [tallyState, setTallyState] = useState<Record<number, number>>(() => {
        const init: Record<number, number> = {};
        pelaksanaan.items.forEach((item) => {
            init[item.id] = item.qty_tally_count;
        });
        return init;
    });

    // Track pending tally changes with debouncing
    const tallyPendingChanges = useRef<Record<number, { increment: number; decrement: number }>>({});
    const tallyTimeouts = useRef<Record<number, NodeJS.Timeout>>({});
    const tallyProcessing = useRef<Set<number>>(new Set());
    const [tallyPendingItems, setTallyPendingItems] = useState<Set<number>>(new Set());
    const [negosiasiKompetitifValues, setNegosiasiKompetitifValues] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {};
        (pelaksanaan.calon_penyedia ?? [])
            .filter((c) => c.status === 'negosiasi' || c.status === 'terpilih')
            .forEach((c) =>
                c.penawaran.forEach((p) => {
                    init[`${c.id}_${p.pelaksanaan_pengadaan_item_id}`] =
                        p.harga_negosiasi != null ? String(Math.round(Number(p.harga_negosiasi))) : '';
                }),
            );
        return init;
    });
    const [penetapanCalonId, setPenetapanCalonId] = useState<number | null>(
        (pelaksanaan.calon_penyedia ?? []).find((c) => c.status === 'terpilih')?.id ?? null,
    );
    const [penetapanForm, setPenetapanForm] = useState({
        contract_number: pelaksanaan.contract_number ?? '',
        contract_date: pelaksanaan.contract_date ?? '',
        keterangan: pelaksanaan.keterangan ?? '',
    });
    const [hargaValues, setHargaValues] = useState<Record<number, string>>(() => {
        const init: Record<number, string> = {};
        const calon = (pelaksanaan.calon_penyedia ?? [])[0];
        if (calon) {
            calon.penawaran.forEach((p) => {
                init[p.pelaksanaan_pengadaan_item_id] = p.harga_negosiasi != null ? String(Math.round(Number(p.harga_negosiasi))) : '';
            });
        }
        return init;
    });
    const [hargaNegosiasiForm, setHargaNegosiasiForm] = useState({
        contract_number: pelaksanaan.contract_number ?? '',
        contract_date: pelaksanaan.contract_date ?? '',
        keterangan: pelaksanaan.keterangan ?? '',
    });

    const encodedId = btoa(JSON.stringify({ id: pelaksanaan.id }));

    // ── thousands-separator helper for negosiasi inputs ──
    const formatThousands = (value: string): string => {
        const digits = value.replace(/\D/g, '');
        if (!digits) return '';
        return Number(digits).toLocaleString('id-ID');
    };

    const getInertiaErrorMessage = (page: any): string | null => {
        return page?.props?.error ? String(page.props.error) : null;
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Pengadaan Barang', href: '#' },
        { title: 'Pelaksanaan Pengadaan', href: '/pelaksanaan-pengadaan' },
        { title: `Detail #${pelaksanaan.id}`, href: `/pelaksanaan-pengadaan/${pelaksanaan.id}` },
    ];

    const statusConfig = STATUS_CONFIG[pelaksanaan.status] || STATUS_CONFIG.perencanaan;
    const StatusIcon = statusConfig.icon;

    const itemsVerified = pelaksanaan.items.filter((i) => i.is_verified).length;
    const totalItems = pelaksanaan.items.length;
    const allVerified = itemsVerified === totalItems && totalItems > 0;

    // ── helpers ──
    const getPenawaranHarga = (calonId: number, itemId: number): string => penawaranValues[`${calonId}_${itemId}`] ?? '';

    const getTotalPenawaranCalon = (calonId: number): number =>
        pelaksanaan.items.reduce((sum, item) => {
            const val = parseFloat(getPenawaranHarga(calonId, item.id));
            return sum + (isNaN(val) ? 0 : val * item.qty);
        }, 0);

    // ── handlers ──
    const handleAdvanceStatus = () => {
        router.post(
            route('pelaksanaan.pengadaan.advance', encodedId),
            {},
            {
                onSuccess: () => toast.success('Status berhasil diperbarui'),
                onError: (errors: any) => toast.error(errors.error || 'Gagal mengubah status'),
            },
        );
    };

    const handleInitMode = () => {
        router.post(
            route('pelaksanaan.pengadaan.pemilihan.init', encodedId),
            { mode_pemilihan: selectedMode },
            {
                onSuccess: () => {
                    toast.success('Mode pemilihan ditetapkan');
                    setInitModeDialog(false);
                },
                onError: (e: any) => toast.error(e.error || 'Gagal menetapkan mode'),
            },
        );
    };

    const handleAdvanceTahap = () => {
        router.post(
            route('pelaksanaan.pengadaan.pemilihan.advance.tahap', encodedId),
            {},
            {
                onSuccess: () => toast.success('Tahap berhasil diperbarui'),
                onError: (e: any) => toast.error(e.error || 'Gagal memperbarui tahap'),
            },
        );
    };

    const openAddCalon = () => {
        setEditingCalon(null);
        setCalonForm({ nama: '', jenis_badan_usaha: '', nama_pemilik: '', npwp: '', kontak: '', is_whatsapp: false, nomor_rekening: '' });
        setCalonErrors({});
        setCalonDialog(true);
    };

    const openEditCalon = (calon: CalonPenyedia) => {
        setEditingCalon(calon);
        setCalonForm({
            nama: calon.nama,
            jenis_badan_usaha: calon.jenis_badan_usaha,
            nama_pemilik: calon.nama_pemilik,
            npwp: calon.npwp ?? '',
            kontak: calon.kontak,
            is_whatsapp: calon.is_whatsapp,
            nomor_rekening: calon.nomor_rekening ?? '',
        });
        setCalonErrors({});
        setCalonDialog(true);
    };

    const handleSaveCalon = (e: FormEvent) => {
        e.preventDefault();
        const callbacks = {
            onSuccess: () => {
                toast.success(editingCalon ? 'Data penyedia diperbarui' : 'Calon penyedia ditambahkan');
                setCalonDialog(false);
            },
            onError: (errs: any) => {
                setCalonErrors(errs);
                toast.error('Gagal menyimpan data penyedia');
            },
        };
        if (editingCalon) {
            router.put(
                route('pelaksanaan.pengadaan.calon.update', { pelaksanaan: encodedId, calon: btoa(JSON.stringify({ id: editingCalon.id })) }),
                calonForm,
                callbacks,
            );
        } else {
            router.post(route('pelaksanaan.pengadaan.calon.store', encodedId), calonForm, callbacks);
        }
    };

    const handleDeleteCalon = (calon: CalonPenyedia) => {
        if (!confirm(`Hapus calon penyedia "${calon.nama}"?`)) return;
        router.delete(route('pelaksanaan.pengadaan.calon.destroy', { pelaksanaan: encodedId, calon: btoa(JSON.stringify({ id: calon.id })) }), {
            onSuccess: () => toast.success('Calon penyedia dihapus'),
            onError: (e: any) => toast.error(e.error || 'Gagal menghapus'),
        });
    };

    const handleSavePenawaran = () => {
        const penawaran = pelaksanaan.calon_penyedia.flatMap((c) =>
            pelaksanaan.items.map((item) => ({
                calon_penyedia_id: c.id,
                pelaksanaan_pengadaan_item_id: item.id,
                harga_penawaran: parseFloat(getPenawaranHarga(c.id, item.id).replace(/\D/g, '')) || 0,
            })),
        );
        router.post(
            route('pelaksanaan.pengadaan.penawaran.store', encodedId),
            { penawaran },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Penawaran disimpan'),
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan penawaran'),
            },
        );
    };

    const handleSaveAndAdvancePenawaran = () => {
        const penawaran = pelaksanaan.calon_penyedia.flatMap((c) =>
            pelaksanaan.items.map((item) => ({
                calon_penyedia_id: c.id,
                pelaksanaan_pengadaan_item_id: item.id,
                harga_penawaran: parseFloat(getPenawaranHarga(c.id, item.id).replace(/\D/g, '')) || 0,
            })),
        );

        router.post(
            route('pelaksanaan.pengadaan.penawaran.store', encodedId),
            { penawaran },
            {
                preserveScroll: true,
                onSuccess: () => {
                    router.post(
                        route('pelaksanaan.pengadaan.pemilihan.advance.tahap', encodedId),
                        {},
                        {
                            preserveScroll: true,
                            onSuccess: () => toast.success('Penawaran disimpan, lanjut ke Evaluasi'),
                            onError: (e: any) => toast.error(e.error || 'Gagal melanjutkan tahap'),
                        },
                    );
                },
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan penawaran'),
            },
        );
    };

    const handleSaveEvaluasi = () => {
        const totalCalonPenyedia = pelaksanaan.calon_penyedia?.length ?? 0;
        if (negosiasiIds.length === 0) {
            toast.error('Pilih minimal 1 penyedia untuk dilanjutkan ke negosiasi');
            return;
        }
        if (negosiasiIds.length >= totalCalonPenyedia) {
            toast.error('Tidak boleh memilih semua penyedia. Minimal 1 penyedia harus dieliminasi.');
            return;
        }
        router.post(
            route('pelaksanaan.pengadaan.evaluasi', encodedId),
            { negosiasi_ids: negosiasiIds },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Pilihan evaluasi disimpan'),
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan evaluasi'),
            },
        );
    };

    const handleSaveAndAdvanceEvaluasi = () => {
        const totalCalonPenyedia = pelaksanaan.calon_penyedia?.length ?? 0;
        if (negosiasiIds.length === 0) {
            toast.error('Pilih minimal 1 penyedia untuk dilanjutkan ke negosiasi');
            return;
        }
        if (negosiasiIds.length >= totalCalonPenyedia) {
            toast.error('Tidak boleh memilih semua penyedia. Minimal 1 penyedia harus dieliminasi.');
            return;
        }
        router.post(
            route('pelaksanaan.pengadaan.evaluasi', encodedId),
            { negosiasi_ids: negosiasiIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    router.post(
                        route('pelaksanaan.pengadaan.pemilihan.advance.tahap', encodedId),
                        {},
                        {
                            preserveScroll: true,
                            onSuccess: () => toast.success('Evaluasi disimpan, lanjut ke Input Harga Negosiasi'),
                            onError: (e: any) => toast.error(e.error || 'Gagal melanjutkan tahap'),
                        },
                    );
                },
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan evaluasi'),
            },
        );
    };

    const handleSaveNegosiasiKompetitif = () => {
        const negosiasiCalon = (pelaksanaan.calon_penyedia ?? []).filter((c) => c.status === 'negosiasi');
        const penawaran = negosiasiCalon.flatMap((c) =>
            pelaksanaan.items.map((item) => ({
                calon_penyedia_id: c.id,
                pelaksanaan_pengadaan_item_id: item.id,
                harga_negosiasi: parseFloat(negosiasiKompetitifValues[`${c.id}_${item.id}`]?.replace(/\D/g, '') ?? '0') || 0,
            })),
        );
        router.post(
            route('pelaksanaan.pengadaan.negosiasi.kompetitif', encodedId),
            { penawaran },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    const errorMessage = getInertiaErrorMessage(page);
                    if (errorMessage) {
                        toast.error(errorMessage);
                        return;
                    }

                    toast.success('Harga negosiasi disimpan');
                },
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan harga negosiasi'),
            },
        );
    };

    const handleSaveAndAdvanceNegosiasi = () => {
        const negosiasiCalon = (pelaksanaan.calon_penyedia ?? []).filter((c) => c.status === 'negosiasi');
        const penawaran = negosiasiCalon.flatMap((c) =>
            pelaksanaan.items.map((item) => ({
                calon_penyedia_id: c.id,
                pelaksanaan_pengadaan_item_id: item.id,
                harga_negosiasi: parseFloat(negosiasiKompetitifValues[`${c.id}_${item.id}`]?.replace(/\D/g, '') ?? '0') || 0,
            })),
        );
        router.post(
            route('pelaksanaan.pengadaan.negosiasi.kompetitif', encodedId),
            { penawaran },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    const errorMessage = getInertiaErrorMessage(page);
                    if (errorMessage) {
                        toast.error(errorMessage);
                        return;
                    }

                    router.post(
                        route('pelaksanaan.pengadaan.pemilihan.advance.tahap', encodedId),
                        {},
                        {
                            preserveScroll: true,
                            onSuccess: (advancePage: any) => {
                                const advanceErrorMessage = getInertiaErrorMessage(advancePage);
                                if (advanceErrorMessage) {
                                    toast.error(advanceErrorMessage);
                                    return;
                                }

                                toast.success('Harga negosiasi disimpan, lanjut ke Penetapan');
                            },
                            onError: (e: any) => toast.error(e.error || 'Gagal melanjutkan tahap'),
                        },
                    );
                },
                onError: (e: any) => toast.error(e.error || 'Gagal menyimpan harga negosiasi'),
            },
        );
    };

    const handleTetapkan = (e: FormEvent) => {
        e.preventDefault();
        router.post(
            route('pelaksanaan.pengadaan.tetapkan', encodedId),
            { calon_penyedia_id: penetapanCalonId, ...penetapanForm },
            {
                onSuccess: () => toast.success('Penyedia berhasil ditetapkan'),
                onError: (errs: any) => toast.error(errs.error || 'Gagal menetapkan penyedia'),
            },
        );
    };

    const handleSaveHargaNegosiasi = (e: FormEvent) => {
        e.preventDefault();
        const harga = pelaksanaan.items.map((item) => ({
            pelaksanaan_pengadaan_item_id: item.id,
            harga_negosiasi: parseFloat(hargaValues[item.id] ?? '0') || 0,
        }));
        router.post(
            route('pelaksanaan.pengadaan.harga.negosiasi', encodedId),
            { ...hargaNegosiasiForm, harga },
            {
                onSuccess: () => toast.success('Harga negosiasi disimpan'),
                onError: (errs: any) => toast.error(errs.error || 'Gagal menyimpan harga'),
            },
        );
    };

    const handleTally = (itemId: number, action: 'increment' | 'decrement', quantity = 1) => {
        if (tallyLocked) {
            toast.error('Tally tidak dapat diubah setelah lembar kontrol dicetak');
            return;
        }
        const item = pelaksanaan.items.find((i) => i.id === itemId);
        if (!item) return;

        const current = tallyState[itemId] ?? item.qty_tally_count;

        // Validate increment
        if (action === 'increment' && current >= item.qty) {
            toast.error(`Jumlah tally tidak boleh melebihi ${item.qty}`);
            return;
        }
        // Validate decrement
        if (action === 'decrement' && current <= 0) return;

        const actualQty = action === 'increment' ? Math.min(quantity, item.qty - current) : Math.min(quantity, current);
        const newCount = action === 'increment' ? current + actualQty : current - actualQty;

        // Optimistically update UI
        setTallyState((prev) => ({ ...prev, [itemId]: newCount }));

        // Track pending changes
        if (!tallyPendingChanges.current[itemId]) {
            tallyPendingChanges.current[itemId] = { increment: 0, decrement: 0 };
        }
        if (action === 'increment') {
            tallyPendingChanges.current[itemId].increment += actualQty;
        } else {
            tallyPendingChanges.current[itemId].decrement += actualQty;
        }

        // Update pending items state for UI
        setTallyPendingItems((prev) => new Set(prev).add(itemId));

        // Clear existing timeout
        if (tallyTimeouts.current[itemId]) {
            clearTimeout(tallyTimeouts.current[itemId]);
        }

        // Debounce: send request after 500ms of inactivity
        tallyTimeouts.current[itemId] = setTimeout(() => {
            flushTallyChanges(itemId);
        }, 500);
    };

    const flushTallyChanges = (itemId: number) => {
        const changes = tallyPendingChanges.current[itemId];
        if (!changes || tallyProcessing.current.has(itemId)) return;

        const netChange = changes.increment - changes.decrement;
        if (netChange === 0) {
            // No net change, just clear pending
            delete tallyPendingChanges.current[itemId];
            setTallyPendingItems((prev) => {
                const next = new Set(prev);
                next.delete(itemId);
                return next;
            });
            return;
        }

        const action = netChange > 0 ? 'increment' : 'decrement';
        const quantity = Math.abs(netChange);

        // Mark as processing
        tallyProcessing.current.add(itemId);

        router.post(
            route('pelaksanaan.pengadaan.items.tally', itemId),
            { action, quantity },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    // Clear pending changes on success
                    delete tallyPendingChanges.current[itemId];
                    tallyProcessing.current.delete(itemId);
                    setTallyPendingItems((prev) => {
                        const next = new Set(prev);
                        next.delete(itemId);
                        return next;
                    });
                },
                onError: () => {
                    // Rollback to previous state
                    const item = pelaksanaan.items.find((i) => i.id === itemId);
                    if (item) {
                        setTallyState((prev) => ({ ...prev, [itemId]: item.qty_tally_count }));
                    }
                    delete tallyPendingChanges.current[itemId];
                    tallyProcessing.current.delete(itemId);
                    setTallyPendingItems((prev) => {
                        const next = new Set(prev);
                        next.delete(itemId);
                        return next;
                    });
                    toast.error('Gagal menyimpan tally. Data telah dikembalikan ke nilai sebelumnya.');
                },
            },
        );
    };

    // Cleanup timeouts on unmount
    useEffect(() => {
        const timeouts = tallyTimeouts.current;
        return () => {
            Object.values(timeouts).forEach((timeout) => clearTimeout(timeout));
        };
    }, []);

    const handleResetTally = (itemId: number) => {
        if (tallyLocked) {
            toast.error('Tally tidak dapat diubah setelah lembar kontrol dicetak');
            return;
        }

        // Clear any pending changes and timeouts
        if (tallyTimeouts.current[itemId]) {
            clearTimeout(tallyTimeouts.current[itemId]);
            delete tallyTimeouts.current[itemId];
        }
        delete tallyPendingChanges.current[itemId];
        setTallyPendingItems((prev) => {
            const next = new Set(prev);
            next.delete(itemId);
            return next;
        });

        // Optimistically reset to 0
        setTallyState((prev) => ({ ...prev, [itemId]: 0 }));

        router.post(
            route('pelaksanaan.pengadaan.items.reset.tally', itemId),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    toast.success('Tally berhasil direset');
                },
                onError: () => {
                    // Rollback to server value
                    const item = pelaksanaan.items.find((i) => i.id === itemId);
                    if (item) {
                        setTallyState((prev) => ({ ...prev, [itemId]: item.qty_tally_count }));
                    }
                    toast.error('Gagal reset tally');
                },
            },
        );
    };

    const handleManualVerify = (e: FormEvent) => {
        e.preventDefault();

        if (!verificationFile) {
            toast.error('File verifikasi harus diunggah');
            return;
        }

        if (isMatchSelection === null) {
            toast.error('Pilih status kesesuaian barang');
            return;
        }

        const formData = new FormData();
        formData.append('verification_method', 'manual');
        formData.append('verification_document', verificationFile);
        formData.append('is_match', isMatchSelection ? '1' : '0');

        setSubmitting(true);

        router.post(route('pelaksanaan.pengadaan.verify.manual', encodedId), formData, {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Verifikasi manual berhasil disimpan');
                setManualVerifyDialog(false);
                setVerificationFile(null);
                setIsMatchSelection(null);
            },
            onError: (errors: any) => toast.error(errors.error || 'Gagal menyimpan verifikasi'),
            onFinish: () => setSubmitting(false),
        });
    };

    const canAdvanceFromPerencanaan = pelaksanaan.status === 'perencanaan' && canAdvanceStatus;
    const canAdvanceFromPenyedia = pelaksanaan.status === 'pemilihan_penyedia' && canAdvanceStatus && pelaksanaan.tahap_pemilihan === 'selesai';
    const canManageHandoverFeature = pelaksanaan.status === 'serah_terima' && canManageHandover;

    // For manual verification, ensure document is uploaded and all items are verified (sesuai)
    const canCompleteHandover =
        pelaksanaan.status === 'serah_terima' &&
        allVerified &&
        (canEdit || canManageHandover) &&
        (pelaksanaan.verification_method === 'manual' ? !!pelaksanaan.verification_document : true);

    const tallyLocked = !!pelaksanaan.control_sheet_printed_at;
    const canOpenManualVerify = pelaksanaan.status === 'serah_terima' && canManageHandoverFeature && tallyLocked;

    const handlePrintControlSheet = () => {
        window.open(route('pelaksanaan.pengadaan.control.sheet', encodedId), '_blank');

        // The print endpoint stores control_sheet_printed_at; reload to reflect lock state in UI.
        setTimeout(() => {
            router.reload();
        }, 700);
    };

    // ── pemilihan tahap helpers ──
    const pemilihanTahapOrder =
        pelaksanaan.mode_pemilihan === 'kompetitif'
            ? ['input_penyedia', 'input_penawaran', 'evaluasi', 'negosiasi_harga', 'penetapan', 'selesai']
            : ['input_penyedia', 'input_harga', 'selesai'];
    const currentPemilihanIndex = pemilihanTahapOrder.indexOf(pelaksanaan.tahap_pemilihan ?? '');
    const isTahapVisible = (tahap: string): boolean => {
        const idx = pemilihanTahapOrder.indexOf(tahap);
        return idx !== -1 && idx <= currentPemilihanIndex;
    };
    const isTahapCurrent = (tahap: string): boolean => pemilihanTahapOrder.indexOf(tahap) === currentPemilihanIndex;
    const isTahapPast = (tahap: string): boolean => {
        const idx = pemilihanTahapOrder.indexOf(tahap);
        return idx !== -1 && idx < currentPemilihanIndex;
    };

    const [activePemilihanTab, setActivePemilihanTab] = useState(pelaksanaan.tahap_pemilihan ?? '');
    useEffect(() => {
        setActivePemilihanTab(pelaksanaan.tahap_pemilihan ?? '');
    }, [pelaksanaan.tahap_pemilihan]);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Pelaksanaan Pengadaan #${pelaksanaan.id}`} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                {/* Header */}
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:p-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Detail Pelaksanaan Pengadaan</h1>
                        <p className="mt-1 text-muted-foreground">{pelaksanaan.perencanaan_pengadaan.judul}</p>
                    </div>
                    <Button variant="outline" onClick={() => router.get(route('pelaksanaan.pengadaan.index'))} className="cursor-pointer">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Kembali
                    </Button>
                </div>

                {/* Status  and Actions */}
                <Card className="border-border/70 bg-card/80 shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Badge className={`${statusConfig.className} px-4 py-2 text-base`}>
                                    <StatusIcon className="mr-2 h-5 w-5" />
                                    {statusConfig.label}
                                </Badge>

                                {pelaksanaan.status === 'serah_terima' && (
                                    <div className="text-sm">
                                        <span className="font-medium">Progress:</span> {itemsVerified} / {totalItems} item terverifikasi
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3">
                                {canAdvanceFromPerencanaan && (
                                    <Button onClick={handleAdvanceStatus}>
                                        Lanjut ke Pemilihan Penyedia
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                )}

                                {canAdvanceFromPenyedia && (
                                    <Button onClick={handleAdvanceStatus}>
                                        Lanjut ke Serah Terima
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                )}

                                {canCompleteHandover && (
                                    <Button onClick={handleAdvanceStatus} className="bg-green-600 hover:bg-green-700">
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Selesaikan Pelaksanaan
                                    </Button>
                                )}

                                {pelaksanaan.status === 'completed' && canContinueToTransfer && (
                                    <Button
                                        onClick={() => router.get(`${route('transfer.stok.create')}?pelaksanaan_id=${pelaksanaan.id}`)}
                                        className="bg-indigo-600 hover:bg-indigo-700"
                                    >
                                        Lanjut Proses Transfer ke Stok
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Info Umum */}
                <Card className="border-border/70 bg-card/80 shadow-sm">
                    <CardHeader>
                        <CardTitle>Informasi Umum</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <div>
                            <Label className="text-muted-foreground">Dibuat Oleh</Label>
                            <p className="text-sm font-medium">{pelaksanaan.creator.name}</p>
                        </div>
                        <div>
                            <Label className="text-muted-foreground">Tanggal Dibuat</Label>
                            <p className="text-sm font-medium">{dayjs(pelaksanaan.created_at).format('DD MMMM YYYY HH:mm')}</p>
                        </div>
                        <div>
                            <Label className="text-muted-foreground">Total Nilai</Label>
                            <p className="text-sm font-medium">{formatCurrency(pelaksanaan.total_value)}</p>
                        </div>
                        {pelaksanaan.verification_completed_at && (
                            <div>
                                <Label className="text-muted-foreground">Selesai Pada</Label>
                                <p className="text-sm font-medium">{dayjs(pelaksanaan.verification_completed_at).format('DD MMMM YYYY HH:mm')}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ============================================================
                    PEMILIHAN PENYEDIA SECTION
                ============================================================ */}
                {(pelaksanaan.status === 'pemilihan_penyedia' || !!pelaksanaan.mode_pemilihan) && (
                    <Card className="border-border/70 bg-card/80 shadow-sm">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center gap-2">
                                    <Users className="h-5 w-5" />
                                    Pemilihan Penyedia
                                </CardTitle>
                                {canManagePenyedia && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => window.open(route('pelaksanaan.pengadaan.technical.spec', encodedId), '_blank')}
                                        className="cursor-pointer"
                                    >
                                        <Download className="mr-2 h-4 w-4" />
                                        Spesifikasi Teknis (PDF)
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Init mode - no mode set yet */}
                            {!pelaksanaan.mode_pemilihan && canManagePenyedia && (
                                <div className="rounded-lg border-2 border-dashed border-border/80 bg-muted/20 p-6 text-center dark:bg-muted/10">
                                    <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                                    <p className="mb-1 font-medium">Pilih Mode Pemilihan Penyedia</p>
                                    <p className="mb-4 text-sm text-muted-foreground">
                                        Tentukan apakah pengadaan ini menggunakan lebih dari 1 calon penyedia (kompetitif) atau langsung 1 penyedia.
                                    </p>
                                    <Button onClick={() => setInitModeDialog(true)}>Mulai Pemilihan Penyedia</Button>
                                </div>
                            )}

                            {/* Stage tabs */}
                            {pelaksanaan.mode_pemilihan && (
                                <div className="overflow-x-auto">
                                    <div className="flex items-center border-b border-border/70 bg-muted/40">
                                        {(pelaksanaan.mode_pemilihan === 'kompetitif'
                                            ? [
                                                  { key: 'input_penyedia', label: 'Daftar Penyedia' },
                                                  { key: 'input_penawaran', label: 'Penawaran Harga' },
                                                  { key: 'evaluasi', label: 'Evaluasi' },
                                                  { key: 'negosiasi_harga', label: 'Harga Negosiasi' },
                                                  { key: 'penetapan', label: 'Penetapan' },
                                                  { key: 'selesai', label: 'Selesai' },
                                              ]
                                            : [
                                                  { key: 'input_penyedia', label: 'Data Penyedia' },
                                                  { key: 'input_harga', label: 'Harga Negosiasi' },
                                                  { key: 'selesai', label: 'Selesai' },
                                              ]
                                        ).map((step) => {
                                            const isPast = isTahapPast(step.key);
                                            const isCurrent = isTahapCurrent(step.key);
                                            const isVisible = isTahapVisible(step.key);
                                            const isSelected = activePemilihanTab === step.key;
                                            return (
                                                <button
                                                    key={step.key}
                                                    type="button"
                                                    onClick={() => isVisible && setActivePemilihanTab(step.key)}
                                                    disabled={!isVisible}
                                                    className={`relative flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                                                        isSelected
                                                            ? isPast
                                                                ? 'border-green-500 text-green-700 dark:text-green-400'
                                                                : 'border-blue-600 text-blue-700 dark:text-blue-400'
                                                            : isVisible
                                                              ? 'border-transparent text-muted-foreground hover:text-foreground'
                                                              : 'cursor-not-allowed border-transparent text-muted-foreground/40'
                                                    }`}
                                                >
                                                    {isPast && <CheckCircle className="h-3.5 w-3.5 text-green-500" />}
                                                    {isCurrent && !isPast && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                                                    {step.label}
                                                </button>
                                            );
                                        })}
                                        <Badge variant="outline" className="mr-1 ml-auto shrink-0 capitalize">
                                            {pelaksanaan.mode_pemilihan === 'kompetitif' ? 'Kompetitif' : '1 Penyedia'}
                                        </Badge>
                                    </div>
                                </div>
                            )}

                            {/* ── STEP: input_penyedia ── */}
                            {activePemilihanTab === 'input_penyedia' && isTahapVisible('input_penyedia') && pelaksanaan.mode_pemilihan && (
                                <div
                                    className={`space-y-4 ${isTahapPast('input_penyedia') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('input_penyedia') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Daftar Penyedia — Selesai</span>
                                        </div>
                                    )}
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-muted-foreground">
                                            {pelaksanaan.mode_pemilihan === 'kompetitif'
                                                ? 'Masukkan minimal 2 calon penyedia.'
                                                : 'Masukkan data penyedia yang akan langsung ditunjuk.'}
                                        </p>
                                        <div className="flex gap-2">
                                            {canManagePenyedia && pelaksanaan.mode_pemilihan && isTahapCurrent('input_penyedia') && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setSelectedMode(pelaksanaan.mode_pemilihan ?? 'kompetitif');
                                                        setInitModeDialog(true);
                                                    }}
                                                >
                                                    Ubah Metode
                                                </Button>
                                            )}
                                            {canManagePenyedia &&
                                                isTahapCurrent('input_penyedia') &&
                                                !(pelaksanaan.mode_pemilihan === 'tunggal' && pelaksanaan.calon_penyedia.length > 0) && (
                                                    <Button size="sm" onClick={openAddCalon}>
                                                        <Plus className="mr-2 h-4 w-4" />
                                                        Tambah Calon Penyedia
                                                    </Button>
                                                )}
                                        </div>
                                    </div>

                                    {pelaksanaan.calon_penyedia.length === 0 ? (
                                        <div className="rounded-md border border-border/70 bg-muted/20 p-4 text-center text-sm text-muted-foreground dark:bg-muted/10">
                                            Belum ada calon penyedia. Klik "Tambah Calon Penyedia" untuk memulai.
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {pelaksanaan.calon_penyedia.map((calon) => (
                                                <div key={calon.id} className="rounded-md border border-border/70 bg-card/60 p-4">
                                                    <div className="flex items-start justify-between">
                                                        <div className="space-y-1">
                                                            <p className="font-semibold">{calon.nama}</p>
                                                            <p className="text-sm text-muted-foreground">
                                                                {calon.jenis_badan_usaha} · Pemilik: {calon.nama_pemilik}
                                                            </p>
                                                            <p className="flex items-center gap-1 text-sm text-muted-foreground">
                                                                <Phone className="h-3 w-3" />
                                                                {calon.kontak}
                                                                {calon.is_whatsapp && (
                                                                    <Badge variant="secondary" className="ml-1 text-xs">
                                                                        WA
                                                                    </Badge>
                                                                )}
                                                            </p>
                                                            {calon.npwp && <p className="text-xs text-muted-foreground">NPWP: {calon.npwp}</p>}
                                                            {calon.nomor_rekening && (
                                                                <p className="text-xs text-muted-foreground">No. Rekening: {calon.nomor_rekening}</p>
                                                            )}
                                                        </div>
                                                        {canManagePenyedia && isTahapCurrent('input_penyedia') && (
                                                            <div className="flex gap-2">
                                                                <Button size="sm" variant="ghost" onClick={() => openEditCalon(calon)}>
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button size="sm" variant="ghost" onClick={() => handleDeleteCalon(calon)}>
                                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {canManagePenyedia &&
                                        isTahapCurrent('input_penyedia') &&
                                        pelaksanaan.calon_penyedia.length >= (pelaksanaan.mode_pemilihan === 'kompetitif' ? 2 : 1) && (
                                            <div className="flex justify-end">
                                                <Button onClick={handleAdvanceTahap}>
                                                    {pelaksanaan.mode_pemilihan === 'kompetitif'
                                                        ? 'Lanjut ke Input Penawaran'
                                                        : 'Lanjut ke Input Harga'}
                                                    <ArrowRight className="ml-2 h-4 w-4" />
                                                </Button>
                                            </div>
                                        )}
                                </div>
                            )}

                            {/* ── STEP: input_penawaran (kompetitif) ── */}
                            {activePemilihanTab === 'input_penawaran' && isTahapVisible('input_penawaran') && (
                                <div
                                    className={`space-y-4 ${isTahapPast('input_penawaran') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('input_penawaran') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Penawaran Harga — Selesai</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground">
                                        Masukkan harga penawaran per barang dari masing-masing calon penyedia.
                                    </p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full table-fixed text-sm">
                                            <thead>
                                                <tr className="border-b border-border/70 bg-muted/60 dark:bg-muted/30">
                                                    <th className="w-[30%] max-w-[30%] p-3 text-left">Barang</th>
                                                    <th className="p-3 text-center">Qty</th>
                                                    {pelaksanaan.calon_penyedia.map((c) => (
                                                        <th key={c.id} className="p-3 text-center">
                                                            {c.nama}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pelaksanaan.items.map((item) => (
                                                    <tr
                                                        key={item.id}
                                                        className="border-b border-border/60 transition-colors hover:bg-muted/20 dark:hover:bg-muted/10"
                                                    >
                                                        <td className="w-[30%] max-w-[30%] p-3 align-top">
                                                            <p className="font-medium">{item.perencanaan_pengadaan_item.nama_barang}</p>
                                                            {item.perencanaan_pengadaan_item.spesifikasi && (
                                                                <p className="text-xs whitespace-pre-wrap text-muted-foreground">
                                                                    {item.perencanaan_pengadaan_item.spesifikasi}
                                                                </p>
                                                            )}
                                                        </td>
                                                        <td className="p-3 text-center">
                                                            {item.qty} {item.perencanaan_pengadaan_item.unit}
                                                        </td>
                                                        {pelaksanaan.calon_penyedia.map((c) => (
                                                            <td key={c.id} className="p-3">
                                                                <Input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    className="w-36"
                                                                    placeholder="0"
                                                                    value={formatThousands(getPenawaranHarga(c.id, item.id))}
                                                                    onChange={(e) =>
                                                                        setPenawaranValues((prev) => ({
                                                                            ...prev,
                                                                            [`${c.id}_${item.id}`]: e.target.value.replace(/\D/g, ''),
                                                                        }))
                                                                    }
                                                                    disabled={!canManagePenyedia || isTahapPast('input_penawaran')}
                                                                />
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                                <tr className="border-t border-border/70 bg-muted/40 font-semibold dark:bg-muted/20">
                                                    <td className="p-3" colSpan={2}>
                                                        Total Penawaran
                                                    </td>
                                                    {pelaksanaan.calon_penyedia.map((c) => (
                                                        <td key={c.id} className="p-3 text-center">
                                                            {formatCurrency(getTotalPenawaranCalon(c.id))}
                                                        </td>
                                                    ))}
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    {canManagePenyedia && isTahapCurrent('input_penawaran') && (
                                        <div className="flex justify-end gap-3">
                                            <Button variant="outline" onClick={handleSavePenawaran}>
                                                <Save className="mr-2 h-4 w-4" />
                                                Simpan Penawaran
                                            </Button>
                                            <Button onClick={handleSaveAndAdvancePenawaran}>
                                                Lanjut ke Evaluasi
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── STEP: evaluasi (kompetitif) ── */}
                            {activePemilihanTab === 'evaluasi' && isTahapVisible('evaluasi') && (
                                <div
                                    className={`space-y-4 ${isTahapPast('evaluasi') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('evaluasi') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Evaluasi — Selesai</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground">
                                        Bandingkan penawaran dan pilih calon penyedia yang akan dilanjutkan ke negosiasi.{' '}
                                        <span className="font-medium text-amber-600 dark:text-amber-400">
                                            Minimal 1 penyedia harus dieliminasi (tidak boleh memilih semua).
                                        </span>
                                    </p>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-border/70 bg-muted/60 dark:bg-muted/30">
                                                    <th className="p-3 text-left">Barang</th>
                                                    <th className="p-3 text-center">Qty</th>
                                                    {pelaksanaan.calon_penyedia.map((c) => (
                                                        <th key={c.id} className="p-3 text-center">
                                                            {c.nama}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pelaksanaan.items.map((item) => (
                                                    <tr
                                                        key={item.id}
                                                        className="border-b border-border/60 transition-colors hover:bg-muted/20 dark:hover:bg-muted/10"
                                                    >
                                                        <td className="p-3 font-medium">{item.perencanaan_pengadaan_item.nama_barang}</td>
                                                        <td className="p-3 text-center">
                                                            {item.qty} {item.perencanaan_pengadaan_item.unit}
                                                        </td>
                                                        {pelaksanaan.calon_penyedia.map((c) => {
                                                            const p = c.penawaran.find((x) => x.pelaksanaan_pengadaan_item_id === item.id);
                                                            return (
                                                                <td key={c.id} className="p-3 text-center">
                                                                    {p?.harga_penawaran != null ? formatCurrency(Number(p.harga_penawaran)) : '-'}
                                                                </td>
                                                            );
                                                        })}
                                                    </tr>
                                                ))}
                                                <tr className="border-t border-border/70 bg-muted/40 font-semibold dark:bg-muted/20">
                                                    <td className="p-3" colSpan={2}>
                                                        Total
                                                    </td>
                                                    {pelaksanaan.calon_penyedia.map((c) => {
                                                        const total = c.penawaran.reduce((sum, p) => {
                                                            const item = pelaksanaan.items.find((i) => i.id === p.pelaksanaan_pengadaan_item_id);
                                                            return sum + Number(p.harga_penawaran ?? 0) * (item?.qty ?? 0);
                                                        }, 0);
                                                        return (
                                                            <td key={c.id} className="p-3 text-center">
                                                                {formatCurrency(total)}
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                    {canManagePenyedia && (
                                        <div className="space-y-3">
                                            <p className="text-sm font-medium">Pilih calon penyedia untuk negosiasi:</p>
                                            <div className="flex flex-wrap gap-3">
                                                {pelaksanaan.calon_penyedia.map((c, index) => {
                                                    const selected = negosiasiIds.includes(c.id);
                                                    const badgeColors = [
                                                        'bg-blue-600',
                                                        'bg-emerald-600',
                                                        'bg-orange-500',
                                                        'bg-purple-600',
                                                        'bg-teal-600',
                                                        'bg-rose-500',
                                                        'bg-indigo-600',
                                                        'bg-amber-500',
                                                    ];
                                                    const badgeColor = badgeColors[index % badgeColors.length];
                                                    return (
                                                        <button
                                                            key={c.id}
                                                            type="button"
                                                            disabled={isTahapPast('evaluasi')}
                                                            onClick={() =>
                                                                !isTahapPast('evaluasi') &&
                                                                setNegosiasiIds((prev) =>
                                                                    negosiasiIds.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                                                                )
                                                            }
                                                            className={`flex items-start gap-2 rounded-lg border-2 px-4 py-3 text-left text-sm transition-all ${
                                                                selected
                                                                    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200 dark:border-blue-500 dark:bg-blue-950/60 dark:ring-blue-800'
                                                                    : 'border-zinc-300 hover:border-muted-foreground/50 hover:bg-muted/50 dark:border-zinc-600 dark:hover:bg-muted/30'
                                                            } disabled:cursor-not-allowed disabled:opacity-60`}
                                                        >
                                                            <span
                                                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${badgeColor}`}
                                                            >
                                                                {index + 1}
                                                            </span>
                                                            <div>
                                                                <div className="flex items-center gap-2">
                                                                    {selected && <CheckCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                                                                    <span className="font-semibold">{c.nama}</span>
                                                                </div>
                                                                <p className="text-xs text-muted-foreground">{c.jenis_badan_usaha}</p>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {isTahapCurrent('evaluasi') && (
                                                <div className="flex justify-end gap-3">
                                                    <Button
                                                        variant="outline"
                                                        onClick={handleSaveEvaluasi}
                                                        disabled={
                                                            negosiasiIds.length === 0 ||
                                                            negosiasiIds.length >= (pelaksanaan.calon_penyedia?.length ?? 0)
                                                        }
                                                    >
                                                        <Save className="mr-2 h-4 w-4" />
                                                        Simpan Pilihan
                                                    </Button>
                                                    <Button
                                                        onClick={handleSaveAndAdvanceEvaluasi}
                                                        disabled={
                                                            negosiasiIds.length === 0 ||
                                                            negosiasiIds.length >= (pelaksanaan.calon_penyedia?.length ?? 0)
                                                        }
                                                    >
                                                        Lanjut ke Input Harga Negosiasi
                                                        <ArrowRight className="ml-2 h-4 w-4" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── STEP: negosiasi_harga (kompetitif) ── */}
                            {activePemilihanTab === 'negosiasi_harga' && isTahapVisible('negosiasi_harga') && (
                                <div
                                    className={`space-y-4 ${isTahapPast('negosiasi_harga') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('negosiasi_harga') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Harga Negosiasi — Selesai</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground">
                                        Masukkan harga setelah negosiasi untuk setiap barang dari masing-masing calon penyedia yang dipilih.
                                    </p>
                                    {(() => {
                                        const negosiasiCalon = (pelaksanaan.calon_penyedia ?? []).filter(
                                            (c) => c.status === 'negosiasi' || c.status === 'terpilih',
                                        );
                                        return (
                                            <div className="space-y-4">
                                                <div className="overflow-x-auto">
                                                    <table className="w-full table-fixed text-sm">
                                                        <thead>
                                                            <tr className="border-b border-border/70 bg-muted/60 dark:bg-muted/30">
                                                                <th className="w-[30%] max-w-[30%] p-3 text-left">Barang</th>
                                                                <th className="p-3 text-center">Qty</th>
                                                                {negosiasiCalon.map((c) => (
                                                                    <th key={c.id} className="p-3 text-center">
                                                                        {c.nama}
                                                                    </th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {pelaksanaan.items.map((item) => (
                                                                <tr
                                                                    key={item.id}
                                                                    className="border-b border-border/60 transition-colors hover:bg-muted/20 dark:hover:bg-muted/10"
                                                                >
                                                                    <td className="w-[30%] max-w-[30%] p-3 align-top">
                                                                        <p className="font-medium">{item.perencanaan_pengadaan_item.nama_barang}</p>
                                                                        {item.perencanaan_pengadaan_item.spesifikasi && (
                                                                            <p className="text-xs whitespace-pre-wrap text-muted-foreground">
                                                                                {item.perencanaan_pengadaan_item.spesifikasi}
                                                                            </p>
                                                                        )}
                                                                    </td>
                                                                    <td className="p-3 text-center">
                                                                        {item.qty} {item.perencanaan_pengadaan_item.unit}
                                                                    </td>
                                                                    {negosiasiCalon.map((c) => (
                                                                        <td key={c.id} className="p-3">
                                                                            <Input
                                                                                type="text"
                                                                                inputMode="numeric"
                                                                                className="w-36"
                                                                                placeholder="0"
                                                                                value={formatThousands(
                                                                                    negosiasiKompetitifValues[`${c.id}_${item.id}`] ?? '',
                                                                                )}
                                                                                onChange={(e) =>
                                                                                    setNegosiasiKompetitifValues((prev) => ({
                                                                                        ...prev,
                                                                                        [`${c.id}_${item.id}`]: e.target.value.replace(/\D/g, ''),
                                                                                    }))
                                                                                }
                                                                                disabled={!canManagePenyedia || isTahapPast('negosiasi_harga')}
                                                                            />
                                                                        </td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                            <tr className="border-t border-border/70 bg-muted/40 font-semibold dark:bg-muted/20">
                                                                <td className="p-3" colSpan={2}>
                                                                    Total Negosiasi
                                                                </td>
                                                                {negosiasiCalon.map((c) => {
                                                                    const total = pelaksanaan.items.reduce((sum, item) => {
                                                                        const val =
                                                                            parseFloat(negosiasiKompetitifValues[`${c.id}_${item.id}`] ?? '0') || 0;
                                                                        return sum + val * item.qty;
                                                                    }, 0);
                                                                    return (
                                                                        <td key={c.id} className="p-3 text-center">
                                                                            {formatCurrency(total)}
                                                                        </td>
                                                                    );
                                                                })}
                                                            </tr>
                                                        </tbody>
                                                    </table>
                                                </div>
                                                {canManagePenyedia && isTahapCurrent('negosiasi_harga') && (
                                                    <div className="flex justify-end gap-3">
                                                        <Button variant="outline" onClick={handleSaveNegosiasiKompetitif}>
                                                            <Save className="mr-2 h-4 w-4" />
                                                            Simpan Harga Negosiasi
                                                        </Button>
                                                        <Button onClick={handleSaveAndAdvanceNegosiasi}>
                                                            Lanjut ke Penetapan
                                                            <ArrowRight className="ml-2 h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}

                            {/* ── STEP: penetapan (kompetitif) ── */}
                            {activePemilihanTab === 'penetapan' && isTahapVisible('penetapan') && (
                                <div
                                    className={`space-y-4 ${isTahapPast('penetapan') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('penetapan') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Penetapan Penyedia — Selesai</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground">
                                        Pilih penyedia yang akan melaksanakan pengadaan dan lengkapi data kontrak.
                                    </p>
                                    <form onSubmit={handleTetapkan} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Pilih Penyedia yang Ditetapkan *</Label>
                                            <div className="flex flex-wrap gap-3">
                                                {pelaksanaan.calon_penyedia
                                                    .filter((c) => c.status === 'negosiasi' || c.status === 'terpilih')
                                                    .map((c, index) => {
                                                        const total = c.penawaran.reduce((sum, p) => {
                                                            const item = pelaksanaan.items.find((i) => i.id === p.pelaksanaan_pengadaan_item_id);
                                                            return sum + Number(p.harga_negosiasi ?? p.harga_penawaran ?? 0) * (item?.qty ?? 0);
                                                        }, 0);
                                                        const badgeColors = [
                                                            'bg-blue-600',
                                                            'bg-emerald-600',
                                                            'bg-orange-500',
                                                            'bg-purple-600',
                                                            'bg-teal-600',
                                                            'bg-rose-500',
                                                            'bg-indigo-600',
                                                            'bg-amber-500',
                                                        ];
                                                        const badgeColor = badgeColors[index % badgeColors.length];
                                                        const isSelected = penetapanCalonId === c.id;
                                                        return (
                                                            <button
                                                                key={c.id}
                                                                type="button"
                                                                onClick={() => !isTahapPast('penetapan') && setPenetapanCalonId(c.id)}
                                                                disabled={isTahapPast('penetapan')}
                                                                className={`flex items-start gap-3 rounded-lg border-2 p-4 text-left text-sm transition-all ${
                                                                    isSelected
                                                                        ? 'border-green-600 bg-green-50 ring-2 ring-green-200 dark:border-green-500 dark:bg-green-950/60 dark:ring-green-800'
                                                                        : 'border-zinc-300 hover:border-muted-foreground/50 hover:bg-muted/50 dark:border-zinc-600 dark:hover:bg-muted/30'
                                                                } disabled:cursor-not-allowed disabled:opacity-60`}
                                                            >
                                                                <span
                                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${badgeColor}`}
                                                                >
                                                                    {index + 1}
                                                                </span>
                                                                <div className="flex-1">
                                                                    <div className="flex items-center gap-2">
                                                                        {isSelected && (
                                                                            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                                                                        )}
                                                                        <span className="font-semibold">{c.nama}</span>
                                                                    </div>
                                                                    <p className="text-muted-foreground">
                                                                        {c.jenis_badan_usaha} ·{' '}
                                                                        <span className="font-medium">{formatCurrency(total)}</span>
                                                                    </p>
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                            </div>
                                        </div>

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="penetapan_contract_number">Nomor Kontrak *</Label>
                                                <Input
                                                    id="penetapan_contract_number"
                                                    value={penetapanForm.contract_number}
                                                    onChange={(e) => setPenetapanForm((p) => ({ ...p, contract_number: e.target.value }))}
                                                    placeholder="012/KONTRAK/2026"
                                                    disabled={isTahapPast('penetapan')}
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="penetapan_contract_date">Tanggal Kontrak *</Label>
                                                <DatePicker
                                                    value={penetapanForm.contract_date}
                                                    onChange={(value) => setPenetapanForm((p) => ({ ...p, contract_date: String(value) }))}
                                                    disabled={isTahapPast('penetapan')}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="penetapan_keterangan">Keterangan</Label>
                                            <Textarea
                                                id="penetapan_keterangan"
                                                value={penetapanForm.keterangan}
                                                onChange={(e) => setPenetapanForm((p) => ({ ...p, keterangan: e.target.value }))}
                                                disabled={isTahapPast('penetapan')}
                                                rows={3}
                                            />
                                        </div>

                                        {canManagePenyedia && isTahapCurrent('penetapan') && (
                                            <div className="flex justify-end">
                                                <Button type="submit" disabled={!penetapanCalonId} className="bg-green-600 hover:bg-green-700">
                                                    <CheckCircle className="mr-2 h-4 w-4" />
                                                    Tetapkan Penyedia
                                                </Button>
                                            </div>
                                        )}
                                    </form>
                                </div>
                            )}

                            {/* ── STEP: input_harga (tunggal) ── */}
                            {activePemilihanTab === 'input_harga' && isTahapVisible('input_harga') && (
                                <div
                                    className={`space-y-4 ${isTahapPast('input_harga') ? 'rounded-md border-l-4 border-l-green-400 pl-4 opacity-80' : ''}`}
                                >
                                    {isTahapPast('input_harga') && (
                                        <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                                            <CheckCircle className="h-4 w-4" />
                                            <span>Input Harga Negosiasi — Selesai</span>
                                        </div>
                                    )}
                                    <p className="text-sm text-muted-foreground">
                                        Masukkan harga hasil negosiasi per barang dan lengkapi data kontrak.
                                    </p>
                                    <form onSubmit={handleSaveHargaNegosiasi} className="space-y-4">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="border-b border-border/70 bg-muted/60 dark:bg-muted/30">
                                                        <th className="p-3 text-left">Barang</th>
                                                        <th className="p-3 text-center">Qty</th>
                                                        <th className="p-3 text-center">Harga Negosiasi / Satuan</th>
                                                        <th className="p-3 text-right">Subtotal</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {pelaksanaan.items.map((item) => {
                                                        const harga = parseFloat(hargaValues[item.id] ?? '0') || 0;
                                                        return (
                                                            <tr
                                                                key={item.id}
                                                                className="border-b border-border/60 transition-colors hover:bg-muted/20 dark:hover:bg-muted/10"
                                                            >
                                                                <td className="p-3">
                                                                    <p className="font-medium">{item.perencanaan_pengadaan_item.nama_barang}</p>
                                                                    {item.perencanaan_pengadaan_item.spesifikasi && (
                                                                        <p className="text-xs whitespace-pre-wrap text-muted-foreground">
                                                                            {item.perencanaan_pengadaan_item.spesifikasi}
                                                                        </p>
                                                                    )}
                                                                </td>
                                                                <td className="p-3 text-center">
                                                                    {item.qty} {item.perencanaan_pengadaan_item.unit}
                                                                </td>
                                                                <td className="p-3">
                                                                    <Input
                                                                        type="text"
                                                                        inputMode="numeric"
                                                                        className="mx-auto w-40"
                                                                        placeholder="0"
                                                                        value={formatThousands(hargaValues[item.id] ?? '')}
                                                                        onChange={(e) =>
                                                                            setHargaValues((prev) => ({
                                                                                ...prev,
                                                                                [item.id]: e.target.value.replace(/\D/g, ''),
                                                                            }))
                                                                        }
                                                                        disabled={isTahapPast('input_harga')}
                                                                        required
                                                                    />
                                                                </td>
                                                                <td className="p-3 text-right">{formatCurrency(harga * item.qty)}</td>
                                                            </tr>
                                                        );
                                                    })}
                                                    <tr className="border-t border-border/70 bg-muted/40 font-semibold dark:bg-muted/20">
                                                        <td className="p-3" colSpan={3}>
                                                            Total Nilai Kontrak
                                                        </td>
                                                        <td className="p-3 text-right">
                                                            {formatCurrency(
                                                                pelaksanaan.items.reduce((sum, item) => {
                                                                    return sum + (parseFloat(hargaValues[item.id] ?? '0') || 0) * item.qty;
                                                                }, 0),
                                                            )}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="harga_contract_number">Nomor Kontrak *</Label>
                                                <Input
                                                    id="harga_contract_number"
                                                    value={hargaNegosiasiForm.contract_number}
                                                    onChange={(e) => setHargaNegosiasiForm((p) => ({ ...p, contract_number: e.target.value }))}
                                                    placeholder="012/KONTRAK/2026"
                                                    disabled={isTahapPast('input_harga')}
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="harga_contract_date">Tanggal Kontrak *</Label>
                                                <DatePicker
                                                    value={hargaNegosiasiForm.contract_date}
                                                    onChange={(value) => setHargaNegosiasiForm((p) => ({ ...p, contract_date: String(value) }))}
                                                    disabled={isTahapPast('input_harga')}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="harga_keterangan">Keterangan</Label>
                                            <Textarea
                                                id="harga_keterangan"
                                                value={hargaNegosiasiForm.keterangan}
                                                onChange={(e) => setHargaNegosiasiForm((p) => ({ ...p, keterangan: e.target.value }))}
                                                disabled={isTahapPast('input_harga')}
                                                rows={3}
                                            />
                                        </div>

                                        {canManagePenyedia && isTahapCurrent('input_harga') && (
                                            <div className="flex justify-end">
                                                <Button type="submit" className="bg-green-600 hover:bg-green-700">
                                                    <CheckCircle className="mr-2 h-4 w-4" />
                                                    Simpan & Selesaikan Pemilihan
                                                </Button>
                                            </div>
                                        )}
                                    </form>
                                </div>
                            )}

                            {/* ── STEP: selesai ── */}
                            {activePemilihanTab === 'selesai' && isTahapVisible('selesai') && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950">
                                        <CheckCircle className="h-5 w-5 text-green-600" />
                                        <p className="text-sm font-medium text-green-700 dark:text-green-300">Pemilihan penyedia telah selesai</p>
                                    </div>
                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div>
                                            <Label className="text-muted-foreground">Penyedia Terpilih</Label>
                                            <p className="text-sm font-medium">{pelaksanaan.penyedia_name || '-'}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground">Nomor Kontrak</Label>
                                            <p className="text-sm font-medium">{pelaksanaan.contract_number || '-'}</p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground">Tanggal Kontrak</Label>
                                            <p className="text-sm font-medium">
                                                {pelaksanaan.contract_date ? dayjs(pelaksanaan.contract_date).format('DD MMMM YYYY') : '-'}
                                            </p>
                                        </div>
                                        <div>
                                            <Label className="text-muted-foreground">Total Nilai</Label>
                                            <p className="text-sm font-medium">{formatCurrency(pelaksanaan.total_value)}</p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Penyedia info card when status is beyond pemilihan */}
                {(pelaksanaan.status === 'serah_terima' || pelaksanaan.status === 'completed') && pelaksanaan.penyedia_name && (
                    <Card className="border-border/70 bg-card/80 shadow-sm">
                        <CardHeader>
                            <CardTitle>Data Penyedia</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 md:grid-cols-2">
                            <div>
                                <Label className="text-muted-foreground">Nama Penyedia</Label>
                                <p className="text-sm font-medium">{pelaksanaan.penyedia_name}</p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground">Nomor Kontrak</Label>
                                <p className="text-sm font-medium">{pelaksanaan.contract_number || '-'}</p>
                            </div>
                            <div>
                                <Label className="text-muted-foreground">Tanggal Kontrak</Label>
                                <p className="text-sm font-medium">
                                    {pelaksanaan.contract_date ? dayjs(pelaksanaan.contract_date).format('DD MMMM YYYY') : '-'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Serah Terima Section */}
                {((pelaksanaan.status === 'serah_terima' && canManageHandoverFeature) ||
                    (pelaksanaan.status === 'completed' && pelaksanaan.verification_method === 'manual')) && (
                    <Card className="border-border/70 bg-card/80 shadow-sm">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle>{pelaksanaan.status === 'completed' ? 'Ringkasan Serah Terima' : 'Panel Serah Terima - PPK'}</CardTitle>
                                {pelaksanaan.status === 'serah_terima' && canManageHandoverFeature && (
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={handlePrintControlSheet} className="cursor-pointer">
                                            <Download className="mr-2 h-4 w-4" />
                                            Cetak Lembar Kontrol
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setManualVerifyDialog(true)}
                                            className="cursor-pointer"
                                            disabled={!canOpenManualVerify}
                                            title={!canOpenManualVerify ? 'Verifikasi manual aktif setelah lembar kontrol dicetak' : undefined}
                                        >
                                            <Upload className="mr-2 h-4 w-4" />
                                            Verifikasi Manual
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            {pelaksanaan.status === 'serah_terima' && tallyLocked && (
                                <div className="mb-3 flex items-center gap-2 rounded-md border border-orange-200 bg-orange-50 p-3 dark:border-orange-800 dark:bg-orange-950">
                                    <CheckCircle className="h-4 w-4 text-orange-500" />
                                    <p className="text-sm text-orange-700 dark:text-orange-300">
                                        Lembar kontrol telah dicetak. Tally tidak dapat diubah lagi.
                                    </p>
                                </div>
                            )}
                            {pelaksanaan.status === 'serah_terima' && !tallyLocked && canManageHandoverFeature && (
                                <div className="mb-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300">
                                    Verifikasi manual akan aktif setelah tombol <strong>Cetak Lembar Kontrol</strong> dijalankan.
                                </div>
                            )}
                            {pelaksanaan.verification_method === 'manual' ? (
                                <div className="rounded-md border border-border/70 bg-muted/15 p-4">
                                    <p className="text-sm">
                                        <strong>Metode Verifikasi:</strong> Manual (diluar sistem)
                                    </p>
                                    {pelaksanaan.verification_document && (
                                        <div className="mt-2 flex items-center gap-3">
                                            <p className="text-sm">
                                                <strong>Dokumen:</strong> Sudah diunggah
                                            </p>
                                            <a
                                                href={`/storage/${pelaksanaan.verification_document}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                download
                                                className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                                            >
                                                <Download className="h-3.5 w-3.5" />
                                                Unduh Dokumen
                                            </a>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Gunakan tombol <strong>Tally</strong> untuk menghitung barang secara sistem, atau gunakan{' '}
                                    <strong>Verifikasi Manual</strong> jika sudah melakukan pengecekan diluar sistem.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Items Table */}
                <Card className="border-border/70 bg-card/80 shadow-sm">
                    <CardHeader>
                        <CardTitle>Daftar Barang</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border/70 bg-muted/40 dark:bg-muted/20">
                                        <th className="p-3 text-left">No</th>
                                        <th className="p-3 text-left">Nama Barang</th>
                                        <th className="p-3 text-center">Jumlah</th>
                                        <th className="p-3 text-left">Satuan</th>
                                        <th className="p-3 text-right">Harga Satuan</th>
                                        <th className="p-3 text-right">Total</th>
                                        {pelaksanaan.status === 'serah_terima' && canManageHandoverFeature && (
                                            <>
                                                <th className="p-3 text-center"># Diterima</th>
                                                <th className="p-3 text-center">Status</th>
                                                <th className="p-3 text-center">Aksi</th>
                                            </>
                                        )}
                                        {pelaksanaan.status === 'completed' && (
                                            <>
                                                <th className="p-3 text-center">Diterima</th>
                                                <th className="p-3 text-center">Status</th>
                                            </>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pelaksanaan.items.map((item, index) => (
                                        <tr
                                            key={item.id}
                                            className="border-b border-border/60 transition-colors hover:bg-muted/30 dark:hover:bg-muted/20"
                                        >
                                            <td className="p-3">{index + 1}</td>
                                            <td className="p-3">
                                                <div>
                                                    <p className="font-medium">{item.perencanaan_pengadaan_item.nama_barang}</p>
                                                    {item.perencanaan_pengadaan_item.spesifikasi && (
                                                        <p className="text-xs whitespace-pre-wrap">{item.perencanaan_pengadaan_item.spesifikasi}</p>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-3 text-center">{item.qty}</td>
                                            <td className="p-3">{item.perencanaan_pengadaan_item.unit}</td>
                                            <td className="p-3 text-right">{formatCurrency(item.unit_price)}</td>
                                            <td className="p-3 text-right">{formatCurrency(item.total_price)}</td>

                                            {pelaksanaan.status === 'serah_terima' && canManageHandoverFeature && (
                                                <>
                                                    <td className="p-3">
                                                        {(() => {
                                                            const tally = tallyState[item.id] ?? item.qty_tally_count;
                                                            const atMax = tally >= item.qty;
                                                            const atMin = tally <= 0;
                                                            const hasPending = tallyPendingItems.has(item.id);
                                                            return (
                                                                <div className="flex flex-col items-center gap-1">
                                                                    {item.qty > 200 && (
                                                                        <div className="flex gap-1">
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'decrement', 100)}
                                                                                disabled={atMin || tallyLocked}
                                                                            >
                                                                                −100
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'increment', 100)}
                                                                                disabled={atMax || tallyLocked}
                                                                            >
                                                                                +100
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                    {item.qty > 100 && (
                                                                        <div className="flex gap-1">
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'decrement', 50)}
                                                                                disabled={atMin || tallyLocked}
                                                                            >
                                                                                −50
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'increment', 50)}
                                                                                disabled={atMax || tallyLocked}
                                                                            >
                                                                                +50
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                    {item.qty > 50 && (
                                                                        <div className="flex gap-1">
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'decrement', 10)}
                                                                                disabled={atMin || tallyLocked}
                                                                            >
                                                                                −10
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                className="h-6 cursor-pointer px-2 text-xs"
                                                                                onClick={() => handleTally(item.id, 'increment', 10)}
                                                                                disabled={atMax || tallyLocked}
                                                                            >
                                                                                +10
                                                                            </Button>
                                                                        </div>
                                                                    )}
                                                                    <div className="flex items-center gap-2">
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => handleTally(item.id, 'decrement')}
                                                                            disabled={atMin || tallyLocked}
                                                                            className="cursor-pointer"
                                                                        >
                                                                            <Minus className="h-3 w-3" />
                                                                        </Button>
                                                                        <div className="relative flex items-center">
                                                                            <span className="w-12 text-center font-medium">{tally}</span>
                                                                            {hasPending && (
                                                                                <span className="absolute -top-1 -right-1 flex h-2 w-2">
                                                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75"></span>
                                                                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500"></span>
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => handleTally(item.id, 'increment')}
                                                                            disabled={atMax || tallyLocked}
                                                                            className="cursor-pointer"
                                                                        >
                                                                            <Plus className="h-3 w-3" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>
                                                    <td className="p-3 text-center">
                                                        {item.is_verified ? (
                                                            <Badge className="bg-green-100 text-green-700">
                                                                <CheckCircle className="mr-1 h-3 w-3" />
                                                                Sesuai
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary">Belum</Badge>
                                                        )}
                                                    </td>
                                                    <td className="p-3 text-center">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() => handleResetTally(item.id)}
                                                            disabled={tallyLocked}
                                                        >
                                                            <RefreshCcw className="h-4 w-4" />
                                                        </Button>
                                                    </td>
                                                </>
                                            )}

                                            {pelaksanaan.status === 'completed' && (
                                                <>
                                                    <td className="p-3 text-center">{item.qty_received}</td>
                                                    <td className="p-3 text-center">
                                                        {item.is_verified ? (
                                                            <Badge className="bg-green-100 text-green-700">
                                                                <CheckCircle className="mr-1 h-3 w-3" />
                                                                Sesuai
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary">Tidak Sesuai</Badge>
                                                        )}
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Dialog: Init Mode Pemilihan */}
            <Dialog open={initModeDialog} onOpenChange={setInitModeDialog}>
                <DialogContent className="border-border/80 bg-card/95">
                    <DialogHeader>
                        <DialogTitle>Pilih Mode Pemilihan Penyedia</DialogTitle>
                        <DialogDescription>Tentukan cara pemilihan penyedia untuk pengadaan ini.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="mode_pemilihan">Metode Pemilihan *</Label>
                            <Select value={selectedMode} onValueChange={(v) => setSelectedMode(v as 'kompetitif' | 'tunggal')}>
                                <SelectTrigger id="mode_pemilihan" className="border-border/80 bg-background/80">
                                    <SelectValue placeholder="Pilih metode" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="kompetitif">Kompetitif (Lebih dari 1 Penyedia)</SelectItem>
                                    <SelectItem value="tunggal">Penunjukan Langsung (1 Penyedia)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="rounded-lg border border-border/80 bg-muted/20 p-4 dark:bg-muted/10">
                            {selectedMode === 'kompetitif' ? (
                                <>
                                    <p className="font-semibold">Kompetitif (Lebih dari 1 Penyedia)</p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Kumpulkan penawaran dari beberapa penyedia, evaluasi, dan pilih yang terbaik. Minimal 2 calon penyedia.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="font-semibold">Penunjukan Langsung (1 Penyedia)</p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Langsung tunjuk 1 penyedia dan input harga hasil negosiasi untuk setiap item pengadaan.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setInitModeDialog(false)}>
                            Batal
                        </Button>
                        <Button onClick={handleInitMode}>Mulai</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog: Tambah/Edit Calon Penyedia */}
            <Dialog open={calonDialog} onOpenChange={setCalonDialog}>
                <DialogContent className="max-w-2xl border-border/80 bg-card/95">
                    <form onSubmit={handleSaveCalon}>
                        <DialogHeader>
                            <DialogTitle>{editingCalon ? 'Edit' : 'Tambah'} Calon Penyedia</DialogTitle>
                            <DialogDescription>Isi data calon penyedia untuk pengadaan ini.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="calon_nama">Nama Perusahaan/Usaha *</Label>
                                <Input
                                    id="calon_nama"
                                    value={calonForm.nama}
                                    onChange={(e) => setCalonForm((p) => ({ ...p, nama: e.target.value }))}
                                    placeholder="PT. Nama Perusahaan"
                                    required
                                />
                                {calonErrors.nama && <p className="text-sm text-destructive">{calonErrors.nama}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="calon_jenis">Jenis Badan Usaha *</Label>
                                <Select
                                    value={calonForm.jenis_badan_usaha}
                                    onValueChange={(v) => setCalonForm((p) => ({ ...p, jenis_badan_usaha: v }))}
                                >
                                    <SelectTrigger id="calon_jenis" className="border-border/80 bg-background/80">
                                        <SelectValue placeholder="Pilih jenis..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {jenisBadanUsahaOptions.map((opt) => (
                                            <SelectItem key={opt} value={opt}>
                                                {opt}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {calonErrors.jenis_badan_usaha && <p className="text-sm text-destructive">{calonErrors.jenis_badan_usaha}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="calon_nama_pemilik">Nama Pemilik *</Label>
                                <Input
                                    id="calon_nama_pemilik"
                                    value={calonForm.nama_pemilik}
                                    onChange={(e) => setCalonForm((p) => ({ ...p, nama_pemilik: e.target.value }))}
                                    placeholder="Nama pemilik/direktur"
                                    required
                                />
                                {calonErrors.nama_pemilik && <p className="text-sm text-destructive">{calonErrors.nama_pemilik}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="calon_npwp">
                                    NPWP <span className="text-muted-foreground">(opsional)</span>
                                </Label>
                                <Input
                                    id="calon_npwp"
                                    value={calonForm.npwp}
                                    onChange={(e) => setCalonForm((p) => ({ ...p, npwp: e.target.value }))}
                                    placeholder="00.000.000.0-000.000"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="calon_kontak">Nomor Kontak/Telepon *</Label>
                                <Input
                                    id="calon_kontak"
                                    value={calonForm.kontak}
                                    onChange={(e) => setCalonForm((p) => ({ ...p, kontak: e.target.value }))}
                                    placeholder="08xxxxxxxxxx"
                                    required
                                />
                                {calonErrors.kontak && <p className="text-sm text-destructive">{calonErrors.kontak}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="calon_rekening">
                                    Nomor Rekening <span className="text-muted-foreground">(opsional)</span>
                                </Label>
                                <Input
                                    id="calon_rekening"
                                    value={calonForm.nomor_rekening}
                                    onChange={(e) => setCalonForm((p) => ({ ...p, nomor_rekening: e.target.value }))}
                                    placeholder="Nomor rekening bank"
                                />
                            </div>

                            <div className="col-span-2 flex items-center gap-3 rounded-md border border-border/70 bg-muted/15 p-3">
                                <Checkbox
                                    id="calon_wa"
                                    checked={calonForm.is_whatsapp}
                                    onCheckedChange={(checked) => setCalonForm((p) => ({ ...p, is_whatsapp: !!checked }))}
                                />
                                <Label htmlFor="calon_wa" className="cursor-pointer">
                                    Nomor kontak dapat dihubungi via WhatsApp
                                </Label>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCalonDialog(false)}>
                                Batal
                            </Button>
                            <Button type="submit">
                                <Save className="mr-2 h-4 w-4" />
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog Verifikasi Manual */}
            <Dialog open={manualVerifyDialog} onOpenChange={setManualVerifyDialog}>
                <DialogContent className="border-border/80 bg-card/95">
                    <form onSubmit={handleManualVerify}>
                        <DialogHeader>
                            <DialogTitle>Verifikasi Manual</DialogTitle>
                            <DialogDescription>Upload hasil lembar kontrol yang sudah diisi secara manual (diluar sistem).</DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="verification_file">Upload Dokumen Verifikasi (PDF/JPG/PNG) *</Label>
                                <Input
                                    id="verification_file"
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={(e) => setVerificationFile(e.target.files?.[0] || null)}
                                />
                                {verificationFile && <p className="text-sm text-muted-foreground">File: {verificationFile.name}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label>Status Kesesuaian Barang *</Label>
                                <div className="flex gap-4">
                                    <Button
                                        type="button"
                                        variant={isMatchSelection === true ? 'default' : 'outline'}
                                        onClick={() => setIsMatchSelection(true)}
                                        className="flex-1"
                                    >
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Sesuai
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={isMatchSelection === false ? 'destructive' : 'outline'}
                                        onClick={() => setIsMatchSelection(false)}
                                        className="flex-1"
                                    >
                                        Tidak Sesuai
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setManualVerifyDialog(false);
                                    setVerificationFile(null);
                                    setIsMatchSelection(null);
                                }}
                                disabled={submitting}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={submitting || !verificationFile || isMatchSelection === null}>
                                <Upload className="mr-2 h-4 w-4" />
                                {submitting ? 'Menyimpan...' : 'Simpan Verifikasi'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
