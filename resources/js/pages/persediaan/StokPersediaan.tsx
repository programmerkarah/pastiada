import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { Head, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Camera,
    Check,
    CheckIcon,
    Copy,
    Eye,
    FileBarChart2,
    FileEdit,
    FileText,
    ImageUp,
    Package,
    PackagePlus,
    Plus,
    ReceiptText,
    Rocket,
    Save,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

type InventoryItem = {
    id_barang: number;
    merk: string;
    nama_barang: string;
    kategori: string;
    kodefikasi_barang?: string;
    kode_barang?: string;
    stok_barang: number;
    stok_tersedia: number;
    stok_booking: number;
    satuan: string;
    status_draft?: number;
    created_at?: string;
    approved_at?: string;
    has_pending_stock?: boolean;
    foto_barang?: string;
    flag_active?: number;
    flag_revisi?: number;
    flag_ditolak?: number;
};

const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'aktif', label: 'Aktif' },
    { value: 'draft', label: 'Draft' },
    { value: 'revisi', label: 'Revisi' },
    { value: 'ditolak', label: 'Ditolak' },
];

const glassDropdownContentClassName =
    'glass-card bubble-shadow w-full border border-white/20 bg-white/80 p-1 text-gray-900 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-950/85 dark:text-white sm:max-w-xs';
const glassDropdownLabelClassName = 'px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-gray-500 dark:text-zinc-400';
const glassDropdownItemClassName =
    'rounded-xl px-3 py-2 text-sm text-gray-700 outline-none focus:bg-white/70 focus:text-gray-900 dark:text-zinc-200 dark:focus:bg-white/10 dark:focus:text-white';
const glassSelectTriggerClassName =
    'glass rounded-xl border border-white/30 bg-white/65 text-sm text-gray-900 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-100';
const glassSelectContentClassName =
    'glass-card bubble-shadow border border-white/20 bg-white/85 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-950/90';

export default function StokPersediaan({
    itemsArr,
    perPage,
    auth,
    kategoriOptions: kategoriOptionsProp = [],
    notificationRejectedItem = null,
    notificationRejectedReason = null,
}: {
    itemsArr: string | any; // dapat berupa string terenkripsi atau object langsung
    perPage: number;
    auth: { user: { role: string } };
    kategoriOptions?: string[];
    notificationRejectedItem?: InventoryItem | null;
    notificationRejectedReason?: string | null;
}) {
    // Define role variables early for use in handleSubmit
    const isAdmin = auth.user.role === 'Admin';
    const isOperator = auth.user.role === 'Operator';
    const isVerifikator = auth.user.role === 'Verifikator';
    const isGuest = auth.user.role === 'Guest';
    const canEditKodefikasi = isAdmin || isVerifikator;

    // State for kodefikasi (Admin/Verifikator only) - moved up
    const [kodeBid, setKodeBid] = useState('');
    const [kodeKel, setKodeKel] = useState('');
    const [kodeSubKel, setKodeSubKel] = useState('');
    const [kodeSubSubKel, setKodeSubSubKel] = useState('');
    const [kodeIndex, setKodeIndex] = useState(''); // Index 5 digit untuk kode_barang

    // Pending kodefikasi values (to be set after lists are loaded)
    const [pendingKode, setPendingKode] = useState<{ bid: string; kel: string; subkel: string; subsubkel: string } | null>(null);

    // State for kodefikasi-only modal (Verifikator)
    const [kodefikasiModalOpen, setKodefikasiModalOpen] = useState(false);
    const [kodefikasiItem, setKodefikasiItem] = useState<InventoryItem | null>(null);
    const [confirmingKodefikasi, setConfirmingKodefikasi] = useState(false);

    // Helper function to format kode index to 5 digits (e.g., 1 -> 00001, 12 -> 00012)
    const formatKodeIndex = (value: string): string => {
        const numericValue = value.replace(/\D/g, ''); // Remove non-numeric characters
        if (!numericValue) return '';
        const num = parseInt(numericValue, 10);
        return String(num).padStart(5, '0');
    };

    const hasMetadataChanges = (): boolean => {
        if (!selectedItem) {
            return false;
        }

        const isNewBarangDitolak = selectedItem.flag_ditolak === 1 && selectedItem.flag_active === 0;

        const kodefikasiBaru =
            canEditKodefikasi && kodeBid && kodeKel && kodeSubKel && kodeSubSubKel
                ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`
                : selectedItem.kodefikasi_barang || '';
        const formattedIndex = formatKodeIndex(kodeIndex);
        const kodeBarangBaru =
            canEditKodefikasi && kodefikasiBaru && formattedIndex ? `${kodefikasiBaru}.${formattedIndex}` : selectedItem.kode_barang || '';

        return (
            data.nama_barang.trim() !== (selectedItem.nama_barang || '').trim() ||
            data.merk.trim() !== (selectedItem.merk || '').trim() ||
            data.kategori.trim() !== (selectedItem.kategori || '').trim() ||
            data.satuan.trim() !== (selectedItem.satuan || '').trim() ||
            (isNewBarangDitolak && data.stok_barang !== selectedItem.stok_barang) ||
            (canEditKodefikasi && kodefikasiBaru !== (selectedItem.kodefikasi_barang || '')) ||
            (canEditKodefikasi && kodeBarangBaru !== (selectedItem.kode_barang || ''))
        );
    };

    const refreshInventory = () => {
        const payload: Record<string, string | number> = {
            per_page: rowsPerPage,
            ...(items.current_page && { page: items.current_page }),
            nama: searchNama,
            ...(selectedKategori && { kategori: selectedKategori }),
        };

        if (selectedStatus === 'aktif') {
            payload.flag_active = 1;
            payload.flag_revisi = 0;
        } else if (selectedStatus === 'draft') {
            payload.flag_active = 0;
            payload.flag_ditolak = 0;
        } else if (selectedStatus === 'revisi') {
            payload.flag_active = 1;
            payload.flag_revisi = 1;
        } else if (selectedStatus === 'ditolak') {
            payload.flag_ditolak = 1;
        }

        router.post(route('persediaan.index'), {
            data: encrypt(payload),
        });
    };

    // Fungsi submit edit barang status_ditolak=1 dan status_draft=5
    const handleSubmit = () => {
        if (!selectedItem) return;

        if (!hasMetadataChanges()) {
            toast.error('Tidak ada perubahan metadata barang. Ubah minimal satu field sebelum mengirim.');
            setConfirming(false);
            return;
        }

        const isRejectedItem = selectedItem.flag_ditolak === 1;

        // Build kodefikasi_barang if Admin/Verifikator changed it (format: 1.bid.kel.subkel.subsubkel)
        const kodefikasiBaru =
            canEditKodefikasi && kodeBid && kodeKel && kodeSubKel && kodeSubSubKel
                ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`
                : undefined;

        // Build kode_barang if kodefikasi and index are set
        const formattedIndex = formatKodeIndex(kodeIndex);
        const kodeBarangBaru = canEditKodefikasi && kodefikasiBaru && formattedIndex ? `${kodefikasiBaru}.${formattedIndex}` : undefined;

        if (isRejectedItem) {
            router.post(
                route('persediaan.update_draft_ditolak'),
                {
                    data: encrypt({
                        id_barang: selectedItem.id_barang,
                        nama_barang: data.nama_barang,
                        merk: data.merk,
                        kategori: data.kategori,
                        satuan: data.satuan,
                        stok_barang: data.stok_barang,
                    }),
                },
                {
                    onSuccess: () => {
                        toast.success('Perbaikan barang ditolak berhasil diajukan dan menunggu verifikasi');
                        setOpen(false);
                        setConfirming(false);
                        setShowNotificationRejectedAction(false);
                        setNotificationActionItem(null);
                        refreshInventory();
                    },
                    onError: (errors) => {
                        toast.error(errors.error || 'Gagal mengajukan perbaikan barang ditolak', { duration: 5000 });
                    },
                },
            );

            return;
        }

        router.post(
            route('persediaan.update_barang', { id: selectedItem.id_barang }),
            {
                nama_barang: data.nama_barang,
                merk: data.merk,
                kategori: data.kategori,
                satuan: data.satuan,
                stok_barang: data.stok_barang,
                ...(kodefikasiBaru && { kodefikasi_barang: kodefikasiBaru }),
                ...(kodeBarangBaru && { kode_barang: kodeBarangBaru }),
            },
            {
                onSuccess: () => {
                    toast.success(isAdmin ? 'Data barang berhasil diperbarui' : 'Perubahan barang diajukan dan menunggu verifikasi');
                    setOpen(false);
                    setConfirming(false);
                    refreshInventory();
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal memperbarui data barang', { duration: 5000 });
                },
            },
        );
    };
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }
    function decrypt(str: string | any) {
        // If already an object, return as is
        if (typeof str === 'object' && str !== null) {
            return str;
        }

        // If it's a string, try to decrypt
        if (typeof str === 'string') {
            try {
                // Handle potential URL encoding
                const cleanStr = str.replace(/\s/g, '');
                return JSON.parse(atob(cleanStr));
            } catch (error) {
                console.error('Decryption error:', error, 'String:', str);
                // Return a default empty structure if decryption fails
                return { data: [], current_page: 1, last_page: 1, per_page: perPage, total: 0 };
            }
        }

        // Fallback for unexpected types
        return { data: [], current_page: 1, last_page: 1, per_page: perPage, total: 0 };
    }

    // Dekripsi data dari backend
    const [currentItemsArr, setCurrentItemsArr] = useState<string | any>(itemsArr);
    useEffect(() => {
        setCurrentItemsArr(itemsArr);
    }, [itemsArr]);
    const items = decrypt(currentItemsArr);
    const user = auth?.user;
    const breadcrumbs = [
        ...(user.role === 'Admin'
            ? [
                  { title: 'Admin', href: '/admin' },
                  { title: 'Persediaan', href: '/admin/persediaan' },
              ]
            : [{ title: 'Persediaan', href: '/stok-barang' }]),
    ];
    const [open, setOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [draftDialogOpen, setDraftDialogOpen] = useState(false);
    const [draftData, setDraftData] = useState<any>(null);
    const [tambahStokOpen, setTambahStokOpen] = useState(false);
    const [tambahStokItem, setTambahStokItem] = useState<InventoryItem | null>(null);
    const [jumlahTambahan, setJumlahTambahan] = useState(0);
    const [confirmingTambahStok, setConfirmingTambahStok] = useState(false);
    const [confirmingDeleteRejected, setConfirmingDeleteRejected] = useState(false);
    const [itemToDeleteRejected, setItemToDeleteRejected] = useState<InventoryItem | null>(null);
    const [notificationActionItem, setNotificationActionItem] = useState<InventoryItem | null>(notificationRejectedItem);
    const [showNotificationRejectedAction, setShowNotificationRejectedAction] = useState(notificationRejectedItem !== null);
    const [uploadFotoOpen, setUploadFotoOpen] = useState(false);
    const [uploadFotoItem, setUploadFotoItem] = useState<InventoryItem | null>(null);
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    const [uploadingFoto, setUploadingFoto] = useState(false);
    const [viewFotoOpen, setViewFotoOpen] = useState(false);
    const [viewFotoItem, setViewFotoItem] = useState<InventoryItem | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [searchNama, setSearchNama] = useState('');
    const [selectedKategori, setSelectedKategori] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const kategoriOptions = useMemo(() => {
        const normalizedFromProp = kategoriOptionsProp.map((kategori) => String(kategori).trim()).filter((kategori) => kategori.length > 0);

        const source: string[] =
            normalizedFromProp.length > 0
                ? normalizedFromProp
                : items.data.map((item: InventoryItem) => String(item.kategori ?? '').trim()).filter((kategori: string) => kategori.length > 0);

        return Array.from(new Set<string>(source)).sort((a, b) => a.localeCompare(b, 'id'));
    }, [items.data, kategoriOptionsProp]);

    // State for satuan combobox (editable dropdown with database options)
    const [satuanOptions, setSatuanOptions] = useState<string[]>([]);
    const [satuanInput, setSatuanInput] = useState('');
    const [showSatuanDropdown, setShowSatuanDropdown] = useState(false);
    const satuanInputRef = useRef<HTMLInputElement>(null);

    // State for kodefikasi lists (Admin/Verifikator only)
    const [listBid, setListBid] = useState<any[]>([]);
    const [listKel, setListKel] = useState<any[]>([]);
    const [listSubKel, setListSubKel] = useState<any[]>([]);
    const [listSubSubKel, setListSubSubKel] = useState<any[]>([]);

    const handlePerPageChange = (value: number) => {
        setRowsPerPage(value); // trigger useEffect
    };

    // Fetch satuan options from database on mount
    useEffect(() => {
        fetch(route('barang.satuan_list'))
            .then((res) => res.json())
            .then((data) => {
                setSatuanOptions(data);
            })
            .catch(() => {
                // Fallback to default options
                setSatuanOptions(['buah', 'pak', 'rim', 'lusin', 'kotak']);
            });
    }, []);

    // Fetch kodefikasi bidang when modal opens (Admin/Verifikator only or kodefikasi modal)
    useEffect(() => {
        if ((open && canEditKodefikasi) || kodefikasiModalOpen) {
            fetch(route('kodefikasi.bid'))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListBid(decoded);
                })
                .catch(() => setListBid([]));
        }
    }, [open, canEditKodefikasi, kodefikasiModalOpen]);

    // Set pending bid value after listBid loads
    useEffect(() => {
        if (listBid.length > 0 && pendingKode?.bid) {
            setKodeBid(pendingKode.bid);
        }
    }, [listBid, pendingKode]);

    // Fetch kodefikasi kelompok when bidang changes
    useEffect(() => {
        if (kodeBid && (canEditKodefikasi || kodefikasiModalOpen)) {
            fetch(route('kodefikasi.kel', { kdbid: kodeBid }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListKel(decoded);
                })
                .catch(() => setListKel([]));
        } else {
            setListKel([]);
        }
    }, [kodeBid, canEditKodefikasi, kodefikasiModalOpen]);

    // Set pending kel value after listKel loads
    useEffect(() => {
        if (listKel.length > 0 && pendingKode?.kel && kodeBid === pendingKode.bid) {
            setKodeKel(pendingKode.kel);
        }
    }, [listKel, pendingKode, kodeBid]);

    // Fetch kodefikasi subkelompok when kelompok changes
    useEffect(() => {
        if (kodeBid && kodeKel && (canEditKodefikasi || kodefikasiModalOpen)) {
            fetch(route('kodefikasi.subkel', { kdbid: kodeBid, kdkel: kodeKel }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListSubKel(decoded);
                })
                .catch(() => setListSubKel([]));
        } else {
            setListSubKel([]);
        }
    }, [kodeBid, kodeKel, canEditKodefikasi, kodefikasiModalOpen]);

    // Set pending subkel value after listSubKel loads
    useEffect(() => {
        if (listSubKel.length > 0 && pendingKode?.subkel && kodeKel === pendingKode.kel) {
            setKodeSubKel(pendingKode.subkel);
        }
    }, [listSubKel, pendingKode, kodeKel]);

    // Fetch kodefikasi subsubkelompok when subkelompok changes
    useEffect(() => {
        if (kodeBid && kodeKel && kodeSubKel && (canEditKodefikasi || kodefikasiModalOpen)) {
            fetch(route('kodefikasi.subsubkel', { kdbid: kodeBid, kdkel: kodeKel, kdsubkel: kodeSubKel }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListSubSubKel(decoded);
                })
                .catch(() => setListSubSubKel([]));
        } else {
            setListSubSubKel([]);
        }
    }, [kodeBid, kodeKel, kodeSubKel, canEditKodefikasi, kodefikasiModalOpen]);

    // Set pending subsubkel value after listSubSubKel loads
    useEffect(() => {
        if (listSubSubKel.length > 0 && pendingKode?.subsubkel && kodeSubKel === pendingKode.subkel) {
            setKodeSubSubKel(pendingKode.subsubkel);
        }
    }, [listSubSubKel, pendingKode, kodeSubKel]);

    // Close satuan dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (satuanInputRef.current && !satuanInputRef.current.contains(event.target as Node)) {
                setShowSatuanDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const { data, setData, processing } = useForm({
        id_barang: 0,
        nama_barang: '',
        merk: '',
        kategori: '',
        satuan: '',
        stok_barang: 0,
        stok_booking: 0,
        stok_tersedia: 0,
    });
    const [rowsPerPage, setRowsPerPage] = useState(perPage ?? 10);

    const openModal = (item: InventoryItem) => {
        if (item.flag_active !== 1 && item.flag_ditolak !== 1) {
            toast.error('Hanya barang aktif atau barang ditolak yang dapat dikelola.');
            return;
        }

        if (isOperator && item.flag_ditolak !== 1 && (item.flag_revisi === 1 || item.has_pending_stock)) {
            toast.error('Barang ini sedang memiliki proses draft/revisi aktif.');
            return;
        }

        setSelectedItem(item);
        setData({
            nama_barang: item.nama_barang,
            merk: item.merk,
            kategori: item.kategori || '',
            satuan: item.satuan || '',
            stok_barang: item.stok_barang,
            stok_booking: item.stok_booking,
            stok_tersedia: item.stok_tersedia,
        });

        // Set satuan input for combobox
        setSatuanInput(item.satuan || '');

        // Parse kode_barang index (last segment after last dot in format x.xx.xx.xx.xxx.index)
        if (canEditKodefikasi && item.kode_barang) {
            const lastDotIndex = item.kode_barang.lastIndexOf('.');
            if (lastDotIndex !== -1) {
                const indexPart = item.kode_barang.substring(lastDotIndex + 1);
                setKodeIndex(indexPart);
            } else {
                setKodeIndex('');
            }
        } else {
            setKodeIndex('');
        }

        // Parse kodefikasi for Admin/Verifikator - set as pending to load after lists are fetched
        if (canEditKodefikasi && item.kodefikasi_barang) {
            const parts = item.kodefikasi_barang.split('.');
            // Format: 1.01.03.02.001 - skip first "1" prefix, so indices are +1
            if (parts.length >= 5 && parts[0] === '1') {
                // Reset current values first
                setKodeBid('');
                setKodeKel('');
                setKodeSubKel('');
                setKodeSubSubKel('');
                // Reset lists
                setListBid([]);
                setListKel([]);
                setListSubKel([]);
                setListSubSubKel([]);
                // Set pending kode values - these will be applied after lists load
                setPendingKode({
                    bid: parts[1] || '',
                    kel: parts[2] || '',
                    subkel: parts[3] || '',
                    subsubkel: parts[4] || '',
                });
            } else {
                setPendingKode(null);
                setKodeBid('');
                setKodeKel('');
                setKodeSubKel('');
                setKodeSubSubKel('');
            }
        } else {
            setPendingKode(null);
            setKodeBid('');
            setKodeKel('');
            setKodeSubKel('');
            setKodeSubSubKel('');
        }

        setOpen(true);
    };

    // Function to open kodefikasi-only modal (for Verifikator)
    const openKodefikasiModal = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        if (item.flag_active !== 1) {
            toast.error('Hanya barang aktif yang dapat dikonfigurasi kodefikasinya.');
            return;
        }

        setKodefikasiItem(item);
        setConfirmingKodefikasi(false);

        // Parse kode_barang index (last segment after last dot in format x.xx.xx.xx.xxx.index)
        if (item.kode_barang) {
            const lastDotIndex = item.kode_barang.lastIndexOf('.');
            if (lastDotIndex !== -1) {
                const indexPart = item.kode_barang.substring(lastDotIndex + 1);
                setKodeIndex(indexPart);
            } else {
                setKodeIndex('');
            }
        } else {
            setKodeIndex('');
        }

        // Parse kodefikasi - set as pending to load after lists are fetched
        if (item.kodefikasi_barang) {
            const parts = item.kodefikasi_barang.split('.');
            // Format: 1.01.03.02.001 - skip first "1" prefix, so indices are +1
            if (parts.length >= 5 && parts[0] === '1') {
                // Reset current values first
                setKodeBid('');
                setKodeKel('');
                setKodeSubKel('');
                setKodeSubSubKel('');
                // Reset lists
                setListBid([]);
                setListKel([]);
                setListSubKel([]);
                setListSubSubKel([]);
                // Set pending kode values
                setPendingKode({
                    bid: parts[1] || '',
                    kel: parts[2] || '',
                    subkel: parts[3] || '',
                    subsubkel: parts[4] || '',
                });
            } else {
                setPendingKode(null);
                setKodeBid('');
                setKodeKel('');
                setKodeSubKel('');
                setKodeSubSubKel('');
            }
        } else {
            setPendingKode(null);
            setKodeBid('');
            setKodeKel('');
            setKodeSubKel('');
            setKodeSubSubKel('');
        }

        setKodefikasiModalOpen(true);
    };

    // Handler submit kodefikasi only (Verifikator)
    const handleSubmitKodefikasiOnly = () => {
        if (!kodefikasiItem || !kodeBid || !kodeKel || !kodeSubKel || !kodeSubSubKel) {
            toast.error('Lengkapi semua kodefikasi terlebih dahulu');
            return;
        }

        const kodefikasiBaru = `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`;

        // Build kode_barang if index is set
        const formattedIndex = formatKodeIndex(kodeIndex);
        const kodeBarangBaru = formattedIndex ? `${kodefikasiBaru}.${formattedIndex}` : undefined;

        router.post(
            route('persediaan.update_barang', { id: kodefikasiItem.id_barang }),
            {
                nama_barang: kodefikasiItem.nama_barang,
                merk: kodefikasiItem.merk,
                kategori: kodefikasiItem.kategori,
                satuan: kodefikasiItem.satuan,
                stok_barang: kodefikasiItem.stok_barang,
                kodefikasi_barang: kodefikasiBaru,
                ...(kodeBarangBaru && { kode_barang: kodeBarangBaru }),
            },
            {
                onSuccess: () => {
                    toast.success('Kodefikasi barang berhasil diperbarui');
                    setKodefikasiModalOpen(false);
                    setConfirmingKodefikasi(false);
                    // Refresh data
                    router.post(route('persediaan.index'), {
                        data: encrypt({
                            per_page: rowsPerPage,
                            ...(items.current_page && { page: items.current_page }),
                            nama: searchNama,
                            ...(selectedKategori && { kategori: selectedKategori }),
                        }),
                    });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal memperbarui kodefikasi barang', { duration: 5000 });
                },
            },
        );
    };

    useEffect(() => {
        const delay = setTimeout(() => {
            const payload: any = {
                nama: searchNama,
                kategori: selectedKategori,
                per_page: rowsPerPage,
            };
            // Kirim filter status ke backend jika dipilih
            if (selectedStatus === 'aktif') {
                payload.flag_active = 1;
                payload.flag_revisi = 0;
            } else if (selectedStatus === 'draft') {
                payload.flag_active = 0;
                payload.flag_ditolak = 0;
            } else if (selectedStatus === 'revisi') {
                payload.flag_active = 1;
                payload.flag_revisi = 1;
            } else if (selectedStatus === 'ditolak') {
                payload.flag_ditolak = 1;
            }
            router.post(
                route('persediaan.index'),
                {
                    data: encrypt(payload),
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                },
            );
        }, 300);

        return () => clearTimeout(delay);
    }, [searchNama, selectedKategori, rowsPerPage, selectedStatus]);

    // Tambahkan fungsi untuk tambah barang
    const handleTambahBarang = () => {
        router.get(route('persediaan.create'));
    };

    // Fungsi untuk menentukan status barang
    const getStatusBarang = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        if (item.flag_ditolak === 1) return 'Ditolak';
        if (item.flag_active === 0 && item.flag_ditolak === 0) return 'Draft';
        if (item.flag_active === 1 && item.flag_revisi === 1) return 'Revisi';
        if (item.flag_active === 1 && item.flag_revisi === 0) return 'Aktif';
        return '-';
    };

    // Filter data berdasarkan status barang
    const filterByStatus = (item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number }) => {
        if (!selectedStatus) return true;
        if (selectedStatus === 'aktif') return item.flag_active === 1 && item.flag_revisi === 0;
        if (selectedStatus === 'ditolak') return item.flag_ditolak === 1;
        if (selectedStatus === 'draft') return item.flag_active === 0 && item.flag_ditolak === 0;
        if (selectedStatus === 'revisi') return item.flag_active === 1 && item.flag_revisi === 1;
        return true;
    };

    const showStatusFilter = isAdmin || isOperator || auth.user.role === 'Verifikator';
    const showStatusColumn = isAdmin || isOperator || auth.user.role === 'Verifikator';
    const showKodeBarangColumn = !isGuest;
    const showActionColumn = isAdmin || isOperator || auth.user.role === 'Verifikator';

    // Fungsi untuk ambil data draft_stok_persediaan
    const fetchDraftData = useCallback(async (id_barang: number, nama_barang: string, merk: string) => {
        try {
            const params = new URLSearchParams({
                id_barang: String(id_barang),
                nama_barang,
                merk,
            });
            const res = await fetch(route('barang.draft_status') + `?${params.toString()}`);
            const data = await res.json();
            setDraftData(data);
        } catch (_err) {
            toast.error('Gagal mengambil data draft');
            setDraftData(null);
        }
    }, []);

    // Handler tombol Detail
    const handleShowDraftDetail = async (id_barang: number, nama_barang: string, merk: string) => {
        await fetchDraftData(id_barang, nama_barang, merk);
        setDraftDialogOpen(true);
    };

    // Handler untuk membuka modal Tambah Stok
    const handleOpenTambahStok = (item: InventoryItem) => {
        // Cek apakah ada pending stock
        if (item.has_pending_stock) {
            toast.error('Tidak dapat menambah stok karena masih ada pengajuan penambahan stok yang belum diverifikasi');
            return;
        }
        setTambahStokItem(item);
        setJumlahTambahan(0);
        setTambahStokOpen(true);
        setConfirmingTambahStok(false);
    };

    // Handler submit Tambah Stok
    const handleSubmitTambahStok = () => {
        if (!tambahStokItem || jumlahTambahan <= 0) {
            toast.error('Jumlah tambahan harus lebih dari 0');
            return;
        }

        router.post(
            route('persediaan.tambah_stok'),
            {
                data: encrypt({
                    id_barang: tambahStokItem.id_barang,
                    jumlah_tambahan: jumlahTambahan,
                }),
            },
            {
                onSuccess: () => {
                    toast.success('Pengajuan penambahan stok berhasil dibuat dan menunggu verifikasi');
                    setTambahStokOpen(false);
                    setConfirmingTambahStok(false);
                    // Refresh data
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal membuat pengajuan penambahan stok', { duration: 5000 });
                },
            },
        );
    };

    // Handler approve penambahan stok oleh Verifikator
    const handleApproveTambahStok = (id_barang: number, jumlah_tambahan: number) => {
        if (jumlah_tambahan <= 0) {
            toast.error('Jumlah tambahan harus lebih dari 0');
            return;
        }

        router.post(
            route('persediaan.approve_tambah_stok'),
            {
                data: encrypt({
                    id_barang,
                    jumlah_tambahan,
                }),
            },
            {
                onSuccess: () => {
                    toast.success('Penambahan stok berhasil disetujui');
                    setDraftDialogOpen(false);
                    // Refresh data
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal menyetujui penambahan stok', { duration: 5000 });
                },
            },
        );
    };

    // Handler aksi di dialog
    const handleVerifikasi = (id_barang: number) => {
        router.post(
            route('persediaan.verifikasi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Barang berhasil diverifikasi');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal verifikasi barang'),
            },
        );
    };

    const handleApproveRevisi = (id_barang: number) => {
        router.post(
            route('persediaan.approve_revisi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Revisi barang disetujui');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menyetujui revisi'),
            },
        );
    };
    const handleRejectTambah = (id_barang: number) => {
        router.post(
            route('persediaan.reject_tambah', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Tambah barang ditolak');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menolak revisi'),
            },
        );
    };

    // Handler untuk buka modal upload foto
    const handleOpenUploadFoto = (item: InventoryItem) => {
        setUploadFotoItem(item);
        setFotoPreview(item.foto_barang ? `/storage/${item.foto_barang}` : null);
        setUploadFotoOpen(true);
    };

    // Handler untuk buka modal view foto
    const handleOpenViewFoto = (item: InventoryItem) => {
        setViewFotoItem(item);
        setViewFotoOpen(true);
    };

    // Handler perubahan file input
    const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validasi ukuran file (max 8MB)
        if (file.size > 8192 * 1024) {
            toast.error('Ukuran file tidak boleh lebih dari 8MB');
            return;
        }

        // Validasi tipe file
        if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
            toast.error('Hanya file gambar (JPEG, PNG, GIF) yang diperbolehkan');
            return;
        }

        // Preview
        const reader = new FileReader();
        reader.onload = (event) => {
            setFotoPreview(event.target?.result as string);
        };
        reader.readAsDataURL(file);
    };

    // Handler submit upload foto
    const handleSubmitUploadFoto = async () => {
        if (!uploadFotoItem || !fileInputRef.current?.files?.[0]) {
            toast.error('Silakan pilih file terlebih dahulu');
            return;
        }

        setUploadingFoto(true);
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

        if (!csrfToken) {
            toast.error('Token keamanan tidak ditemukan. Silakan refresh halaman.');
            setUploadingFoto(false);
            return;
        }

        const formData = new FormData();
        formData.append('id_barang', String(uploadFotoItem.id_barang));
        formData.append('foto', fileInputRef.current.files[0]);
        formData.append('_token', csrfToken);

        try {
            const response = await fetch(route('persediaan.upload_foto', undefined, false), {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'X-CSRF-TOKEN': csrfToken,
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: formData,
            });

            const contentType = response.headers.get('content-type') || '';
            const result = contentType.includes('application/json') ? await response.json() : null;

            if (!response.ok) {
                const fallbackMessage = result?.message || `Upload gagal (HTTP ${response.status})`;
                throw new Error(fallbackMessage);
            }

            if (!result) {
                throw new Error('Respons server tidak valid (bukan JSON).');
            }

            if (result.success) {
                toast.success(result.message);
                setUploadFotoOpen(false);
                setFotoPreview(null);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                // Refresh data
                const payload: any = {
                    nama: searchNama,
                    kategori: selectedKategori,
                    per_page: rowsPerPage,
                };
                if (selectedStatus === 'aktif') {
                    payload.flag_active = 1;
                    payload.flag_revisi = 0;
                } else if (selectedStatus === 'draft') {
                    payload.flag_active = 0;
                    payload.flag_ditolak = 0;
                } else if (selectedStatus === 'revisi') {
                    payload.flag_active = 1;
                    payload.flag_revisi = 1;
                } else if (selectedStatus === 'ditolak') {
                    payload.flag_ditolak = 1;
                }
                router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
            } else {
                toast.error(result.message);
            }
        } catch (error) {
            toast.error('Gagal upload foto: ' + (error instanceof Error ? error.message : 'Unknown error'));
        } finally {
            setUploadingFoto(false);
        }
    };

    const handleRejectRevisi = (id_barang: number) => {
        router.post(
            route('persediaan.reject_revisi', { id: id_barang }),
            { data: encrypt({ id_barang }) },
            {
                onSuccess: () => {
                    toast.success('Revisi barang ditolak');
                    setDraftDialogOpen(false);
                    // Terapkan filter by status pada payload
                    const payload: any = {
                        nama: searchNama,
                        kategori: selectedKategori,
                        per_page: rowsPerPage,
                    };
                    if (selectedStatus === 'aktif') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 0;
                    } else if (selectedStatus === 'draft') {
                        payload.flag_active = 0;
                        payload.flag_ditolak = 0;
                    } else if (selectedStatus === 'revisi') {
                        payload.flag_active = 1;
                        payload.flag_revisi = 1;
                    } else if (selectedStatus === 'ditolak') {
                        payload.flag_ditolak = 1;
                    }
                    router.post(route('persediaan.index'), { data: encrypt(payload) }, { preserveState: true, preserveScroll: true });
                },
                onError: () => toast.error('Gagal menolak revisi'),
            },
        );
    };

    const handleDeleteRejectedItem = (item: InventoryItem) => {
        setItemToDeleteRejected(item);
        setConfirmingDeleteRejected(true);
    };

    const confirmDeleteRejectedItem = () => {
        if (!itemToDeleteRejected) return;

        router.post(
            route('persediaan.delete_ditolak', { id: itemToDeleteRejected.id_barang }),
            {},
            {
                onSuccess: () => {
                    toast.success('Barang ditolak berhasil dihapus');
                    setConfirmingDeleteRejected(false);
                    setItemToDeleteRejected(null);
                    refreshInventory();
                },
                onError: (errors) => {
                    toast.error(errors.error || 'Gagal menghapus barang ditolak');
                    setConfirmingDeleteRejected(false);
                },
            },
        );
    };

    useEffect(() => {
        if (!notificationRejectedItem) {
            return;
        }

        setNotificationActionItem(notificationRejectedItem);
        setShowNotificationRejectedAction(true);
    }, [notificationRejectedItem]);

    const handleNotificationRepairChoice = () => {
        if (!notificationActionItem) {
            return;
        }

        setShowNotificationRejectedAction(false);
        openModal(notificationActionItem);
    };

    const handleNotificationDeleteChoice = () => {
        if (!notificationActionItem) {
            return;
        }

        setShowNotificationRejectedAction(false);
        handleDeleteRejectedItem(notificationActionItem);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Stok Persediaan" />

            <div className="min-h-screen space-y-6 p-4">
                <PageHeader
                    icon={Package}
                    title="Daftar Stok Barang Persediaan"
                    description="Kelola stok, status barang, dan tindakan operasional persediaan"
                    actions={
                        isAdmin ? (
                            <>
                                <Button
                                    variant="outline"
                                    className="cursor-pointer rounded-lg border-green-300 text-green-700 hover:bg-green-50 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/30"
                                    onClick={() => router.get(route('persediaan.master-kodefikasi'))}
                                >
                                    <FileBarChart2 className="mr-2 h-4 w-4" /> Master Kodefikasi Barang
                                </Button>
                                <Button
                                    variant="outline"
                                    className="cursor-pointer rounded-lg border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/30"
                                    onClick={() => router.get(route('persediaan.monthly-stock-report'))}
                                >
                                    <FileBarChart2 className="mr-2 h-4 w-4" /> Report Bulanan
                                </Button>
                                <Button
                                    className="bubble-shadow cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 text-white hover:from-blue-700 hover:to-emerald-700"
                                    onClick={handleTambahBarang}
                                >
                                    <Plus className="mr-2 h-4 w-4" /> Tambah Barang
                                </Button>
                            </>
                        ) : isOperator ? (
                            <>
                                <Button
                                    variant="outline"
                                    className="cursor-pointer rounded-lg border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-300 dark:hover:bg-blue-900/30"
                                    onClick={() => router.get(route('persediaan.monthly-stock-report'))}
                                >
                                    <FileBarChart2 className="mr-2 h-4 w-4" /> Report Bulanan
                                </Button>
                                <Button
                                    className="bubble-shadow cursor-pointer rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 text-white hover:from-blue-700 hover:to-emerald-700"
                                    onClick={handleTambahBarang}
                                >
                                    <Plus className="mr-2 h-4 w-4" /> Tambah Barang
                                </Button>
                            </>
                        ) : isVerifikator ? (
                            <Button
                                variant="outline"
                                className="cursor-pointer rounded-lg border-green-300 text-green-700 hover:bg-green-50 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/30"
                                onClick={() => router.get(route('persediaan.master-kodefikasi'))}
                            >
                                <FileBarChart2 className="mr-2 h-4 w-4" /> Master Kodefikasi Barang
                            </Button>
                        ) : null
                    }
                />

                {/* Filter */}
                <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <Input
                        type="text"
                        placeholder="Cari nama barang..."
                        value={searchNama}
                        onChange={(e) => setSearchNama(e.target.value)}
                        className="glass w-full border border-white/30 focus:border-blue-500 focus:ring-blue-500/20 sm:max-w-sm dark:border-white/10"
                    />

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="outline"
                                className="glass w-full cursor-pointer justify-between border border-white/30 hover:border-blue-500 sm:max-w-xs dark:border-white/10"
                            >
                                {selectedKategori || 'Semua Kategori'}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className={glassDropdownContentClassName}>
                            <DropdownMenuLabel className={glassDropdownLabelClassName}>Pilih Kategori</DropdownMenuLabel>
                            <DropdownMenuItem className={glassDropdownItemClassName} onClick={() => setSelectedKategori('')}>
                                {selectedKategori === '' && <CheckIcon className="mr-2 h-4 w-4" />}
                                Semua Kategori
                            </DropdownMenuItem>
                            {kategoriOptions.map((kategori) => (
                                <DropdownMenuItem
                                    key={String(kategori)}
                                    className={glassDropdownItemClassName}
                                    onClick={() => setSelectedKategori(String(kategori))}
                                >
                                    {selectedKategori === String(kategori) && <CheckIcon className="mr-2 h-4 w-4" />}
                                    {String(kategori)}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* Filter Status Barang hanya untuk admin/operator/verifikator */}
                    {showStatusFilter && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="glass w-full cursor-pointer justify-between border border-white/30 hover:border-blue-500 sm:max-w-xs dark:border-white/10"
                                >
                                    {statusOptions.find((opt) => opt.value === selectedStatus)?.label || 'Semua Status'}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className={glassDropdownContentClassName}>
                                <DropdownMenuLabel className={glassDropdownLabelClassName}>Status Barang</DropdownMenuLabel>
                                {statusOptions.map((opt) => (
                                    <DropdownMenuItem
                                        key={opt.value}
                                        className={glassDropdownItemClassName}
                                        onClick={() => setSelectedStatus(opt.value)}
                                    >
                                        {selectedStatus === opt.value && <CheckIcon className="mr-2 h-4 w-4" />}
                                        {opt.label}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}

                    <div className="mb-2 flex justify-end">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    className="glass w-full cursor-pointer justify-between border border-white/30 hover:border-blue-500 sm:max-w-xs dark:border-white/10"
                                >
                                    Tampilkan: {rowsPerPage} baris
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className={glassDropdownContentClassName}>
                                <DropdownMenuLabel className={glassDropdownLabelClassName}>Jumlah Baris</DropdownMenuLabel>
                                {[10, 20, 50, 100].map((n) => (
                                    <DropdownMenuItem key={n} className={glassDropdownItemClassName} onClick={() => handlePerPageChange(n)}>
                                        {n} baris
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Tabel */}
                <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-6 backdrop-blur-2xl dark:border-white/10">
                    <div className="overflow-x-auto rounded-xl">
                        <table className="min-w-full border-separate border-spacing-y-1 overflow-hidden rounded-xl">
                            <thead className="sticky top-0 z-10">
                                <tr className="glass-strong text-gray-900 dark:text-gray-100">
                                    {showKodeBarangColumn && (
                                        <th className="min-w-[120px] rounded-tl-xl px-6 py-4 text-left text-sm font-bold tracking-wide uppercase">
                                            Kode Barang
                                        </th>
                                    )}
                                    <th
                                        className={`${!showKodeBarangColumn ? 'rounded-tl-xl' : ''} min-w-[180px] px-6 py-4 text-left text-sm font-bold tracking-wide uppercase`}
                                    >
                                        Nama Barang
                                    </th>
                                    <th className="min-w-[120px] px-6 py-4 text-left text-sm font-bold tracking-wide uppercase">Merk</th>
                                    <th className="min-w-[130px] px-6 py-4 text-left text-sm font-bold tracking-wide uppercase">Kategori</th>
                                    <th className="min-w-[120px] px-6 py-4 text-center text-sm font-bold tracking-wide uppercase">Jumlah Stok</th>
                                    <th className="min-w-[100px] px-6 py-4 text-center text-sm font-bold tracking-wide uppercase">Satuan</th>
                                    {showStatusColumn && (
                                        <th className="min-w-[130px] px-6 py-4 text-center text-sm font-bold tracking-wide uppercase">
                                            Status Barang
                                        </th>
                                    )}
                                    {showActionColumn && (
                                        <th className="min-w-[100px] rounded-tr-xl px-6 py-4 text-center text-sm font-bold tracking-wide uppercase">
                                            Aksi
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {items.data.length > 0 ? (
                                    items.data
                                        // Filter status barang sesuai pilihan
                                        .filter(filterByStatus)
                                        .map(
                                            (
                                                item: InventoryItem & { flag_active?: number; flag_revisi?: number; flag_ditolak?: number },
                                                _idx: number,
                                            ) => (
                                                <tr
                                                    key={item.id_barang}
                                                    className="group rounded-xl border-b border-white/10 bg-white/40 transition-all duration-300 hover:bg-white/70 hover:shadow-md dark:border-white/5 dark:bg-white/5 dark:hover:bg-white/10"
                                                >
                                                    {showKodeBarangColumn && (
                                                        <td className="px-6 py-4">
                                                            {item.kode_barang ? (
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-mono text-xs text-gray-700 dark:text-zinc-300">
                                                                        {item.kode_barang}
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-200/70 hover:text-gray-700 dark:text-zinc-400 dark:hover:bg-zinc-700/70 dark:hover:text-zinc-200"
                                                                        onClick={() => {
                                                                            void navigator.clipboard.writeText(item.kode_barang ?? '').then(() => {
                                                                                toast.success('Kode barang berhasil disalin');
                                                                            });
                                                                        }}
                                                                        title="Copy kode barang"
                                                                        aria-label="Copy kode barang"
                                                                    >
                                                                        <Copy className="h-3.5 w-3.5" />
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <span className="font-mono text-xs text-gray-500 dark:text-zinc-500">-</span>
                                                            )}
                                                        </td>
                                                    )}
                                                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-zinc-100">{item.nama_barang}</td>
                                                    <td className="px-6 py-4 text-gray-700 dark:text-zinc-300">{item.merk}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center rounded-lg bg-purple-100 px-3 py-1.5 text-xs font-bold text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                                                            {item.kategori}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-center">
                                                        <span className="inline-flex items-center rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-1.5 text-sm font-bold text-white shadow-sm">
                                                            {item.stok_tersedia}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-center">
                                                        <span className="inline-flex items-center rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                            {item.satuan}
                                                        </span>
                                                    </td>
                                                    {showStatusColumn && (
                                                        <td className="px-4 py-2">
                                                            {/* Jika ada pending stock, tampilkan status itu saja */}
                                                            {item.has_pending_stock ? (
                                                                <span className="flex inline-block items-center gap-1 rounded bg-orange-100 px-2 py-1 font-semibold text-orange-800">
                                                                    <Package className="h-4 w-4" /> Pending Penambahan Stok
                                                                </span>
                                                            ) : (
                                                                <>
                                                                    <span
                                                                        className={
                                                                            item.flag_ditolak === 1
                                                                                ? 'inline-block rounded bg-red-100 px-2 py-1 font-semibold text-red-800'
                                                                                : item.flag_active === 0
                                                                                  ? 'inline-block rounded bg-yellow-100 px-2 py-1 font-semibold text-yellow-800'
                                                                                  : item.flag_active === 1 && item.flag_revisi === 1
                                                                                    ? 'inline-block rounded bg-red-100 px-2 py-1 font-semibold text-red-800'
                                                                                    : item.flag_active === 1 && item.flag_revisi === 0
                                                                                      ? 'inline-block rounded bg-green-100 px-2 py-1 font-semibold text-green-800'
                                                                                      : ''
                                                                        }
                                                                    >
                                                                        {getStatusBarang(item)}
                                                                    </span>
                                                                    {/* Status Baru sebagai span terpisah */}
                                                                    {item.flag_active === 1 &&
                                                                        item.flag_revisi === 0 &&
                                                                        item.approved_at &&
                                                                        (() => {
                                                                            const approved = new Date(item.approved_at);
                                                                            const now = new Date();
                                                                            const diffDays =
                                                                                (now.getTime() - approved.getTime()) / (1000 * 60 * 60 * 24);
                                                                            if (diffDays <= 7) {
                                                                                return (
                                                                                    <span className="ml-2 inline-block rounded bg-blue-100 px-2 py-1 font-semibold text-blue-800">
                                                                                        Baru
                                                                                    </span>
                                                                                );
                                                                            }
                                                                            return null;
                                                                        })()}
                                                                </>
                                                            )}
                                                        </td>
                                                    )}
                                                    {showActionColumn && (
                                                        <td className="px-4 py-3 align-top">
                                                            <div className="flex min-w-[170px] flex-col gap-2.5">
                                                                {/* Tombol Detail untuk Verifikator jika status Draft/Revisi/Pending Stok */}
                                                                {auth.user.role === 'Verifikator' &&
                                                                    ((item.flag_active === 0 && item.flag_ditolak === 0) ||
                                                                        (item.flag_active === 1 && item.flag_revisi === 1) ||
                                                                        item.has_pending_stock) && (
                                                                        <Button
                                                                            className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-blue-700 hover:to-emerald-700 hover:shadow-lg"
                                                                            size="sm"
                                                                            onClick={() =>
                                                                                handleShowDraftDetail(item.id_barang, item.nama_barang, item.merk)
                                                                            }
                                                                        >
                                                                            Lihat Detail
                                                                        </Button>
                                                                    )}

                                                                {/* Tombol Atur Kodefikasi untuk Verifikator pada barang aktif */}
                                                                {isVerifikator &&
                                                                    item.flag_active === 1 &&
                                                                    item.flag_revisi === 0 &&
                                                                    !item.has_pending_stock && (
                                                                        <Button
                                                                            className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-indigo-700 hover:to-purple-700 hover:shadow-lg"
                                                                            size="sm"
                                                                            onClick={() => openKodefikasiModal(item)}
                                                                        >
                                                                            <FileText className="h-4 w-4" />
                                                                            Atur Kodefikasi
                                                                        </Button>
                                                                    )}

                                                                {isOperator && item.flag_ditolak === 1 && (
                                                                    <>
                                                                        <Button
                                                                            className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-amber-700 hover:to-orange-700 hover:shadow-lg"
                                                                            size="sm"
                                                                            onClick={() => openModal(item)}
                                                                        >
                                                                            <FileEdit className="mr-1 h-4 w-4" />
                                                                            Perbaiki
                                                                        </Button>
                                                                        <Button
                                                                            className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-red-700 hover:to-rose-700 hover:shadow-lg"
                                                                            size="sm"
                                                                            onClick={() => handleDeleteRejectedItem(item)}
                                                                        >
                                                                            <Trash2 className="mr-1 h-4 w-4" />
                                                                            Hapus
                                                                        </Button>
                                                                    </>
                                                                )}

                                                                {/* Tombol Edit untuk Admin/Operator */}
                                                                {(isAdmin || isOperator) && item.flag_active === 1 && (
                                                                    <Button
                                                                        className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-yellow-600 to-yellow-700 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-yellow-700 hover:to-yellow-800 hover:shadow-lg"
                                                                        size="sm"
                                                                        onClick={() => openModal(item)}
                                                                    >
                                                                        <FileEdit className="mr-1 h-4 w-4" />
                                                                        Edit
                                                                    </Button>
                                                                )}

                                                                {/* Tombol Tambah Stok untuk Operator pada barang aktif */}
                                                                {isOperator && item.flag_active === 1 && item.flag_revisi === 0 && (
                                                                    <Button
                                                                        className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-emerald-700 hover:to-emerald-800 hover:shadow-lg"
                                                                        size="sm"
                                                                        onClick={() => handleOpenTambahStok(item)}
                                                                        disabled={item.has_pending_stock}
                                                                        title={
                                                                            item.has_pending_stock
                                                                                ? 'Tidak dapat menambah stok karena ada pengajuan pending'
                                                                                : ''
                                                                        }
                                                                    >
                                                                        <Plus className="mr-1 h-4 w-4" />
                                                                        Tambah Stok
                                                                    </Button>
                                                                )}

                                                                {/* Tombol Upload/Perbarui Foto untuk Operator pada barang aktif */}
                                                                {isOperator && item.flag_active === 1 && item.flag_revisi === 0 && (
                                                                    <Button
                                                                        className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-purple-700 hover:to-blue-700 hover:shadow-lg"
                                                                        size="sm"
                                                                        onClick={() => handleOpenUploadFoto(item)}
                                                                    >
                                                                        <Upload className="h-4 w-4" />
                                                                        {item.foto_barang ? 'Perbarui Foto' : 'Upload Foto'}
                                                                    </Button>
                                                                )}

                                                                {/* Tombol Lihat Foto untuk semua user jika barang sudah punya foto */}
                                                                {item.foto_barang && (
                                                                    <Button
                                                                        className="flex w-full cursor-pointer items-center justify-start gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-2 font-semibold text-white shadow-md transition-all duration-200 hover:from-cyan-700 hover:to-blue-700 hover:shadow-lg"
                                                                        size="sm"
                                                                        onClick={() => handleOpenViewFoto(item)}
                                                                    >
                                                                        <Eye className="h-4 w-4" />
                                                                        Lihat Foto
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ),
                                        )
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={5 + (showKodeBarangColumn ? 1 : 0) + (showStatusColumn ? 1 : 0) + (showActionColumn ? 1 : 0)}
                                            className="px-4 py-6 text-center text-muted-foreground"
                                        >
                                            Tidak ada data persediaan yang cocok.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    {items.links.length > 0 && (
                        <div className="mt-6 flex flex-wrap justify-center gap-2">
                            {items.links.map((link_pagination: any, idx: number) => {
                                const isActive = link_pagination.active;
                                const isDisabled = !link_pagination.url;
                                return (
                                    <Button
                                        key={idx}
                                        variant={isActive ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={isDisabled}
                                        className={`cursor-pointer rounded-lg border px-4 py-2 font-semibold transition-all duration-150 ${
                                            isActive
                                                ? 'border-sky-950 bg-sky-950 text-white dark:border-blue-700 dark:bg-blue-700'
                                                : 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50 hover:text-gray-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-emerald-700 dark:hover:text-white'
                                        }`}
                                        onClick={() => {
                                            if (link_pagination.url) {
                                                const searchParams = new URLSearchParams(link_pagination.url.split('?')[1]);
                                                const page = parseInt(searchParams.get('page') ?? '1', 10);
                                                router.post(
                                                    route('persediaan.index'),
                                                    {
                                                        data: encrypt({
                                                            nama: searchNama,
                                                            kategori: selectedKategori,
                                                            per_page: rowsPerPage,
                                                            page,
                                                        }),
                                                    },
                                                    {
                                                        preserveState: true,
                                                        preserveScroll: true,
                                                        onSuccess: (response: any) => {
                                                            if (response?.props?.itemsArr && typeof response.props.itemsArr === 'string') {
                                                                setCurrentItemsArr(response.props.itemsArr);
                                                            }
                                                        },
                                                    },
                                                );
                                            }
                                        }}
                                        dangerouslySetInnerHTML={{ __html: link_pagination.label }}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Edit */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            {selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 0
                                ? 'Perbaiki Barang Baru Ditolak'
                                : selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 1
                                  ? 'Perbaiki Revisi Barang Ditolak'
                                  : 'Update Metadata Barang'}
                        </DialogTitle>
                        {selectedItem?.flag_ditolak === 1 && (
                            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
                                {selectedItem.flag_active === 0
                                    ? 'Barang baru yang ditolak — semua data termasuk jumlah stok dapat diubah.'
                                    : 'Revisi barang aktif yang ditolak — jumlah stok tidak dapat diubah.'}
                            </p>
                        )}
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        {/* Kodefikasi - Editable for Admin/Verifikator */}
                        {canEditKodefikasi ? (
                            <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                                <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Konfigurasi Kodefikasi</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Bidang</label>
                                        <Select
                                            value={kodeBid}
                                            onValueChange={(value) => {
                                                setKodeBid(value);
                                                setKodeKel('');
                                                setKodeSubKel('');
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Bidang" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listBid.map((item: any) => (
                                                    <SelectItem key={item.kdbid} value={item.kdbid}>
                                                        {item.kdbid} - {item.nmbid}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Kelompok</label>
                                        <Select
                                            value={kodeKel}
                                            onValueChange={(value) => {
                                                setKodeKel(value);
                                                setKodeSubKel('');
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeBid}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listKel.map((item: any) => (
                                                    <SelectItem key={item.kdkel} value={item.kdkel}>
                                                        {item.kdkel} - {item.nmkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Sub Kelompok</label>
                                        <Select
                                            value={kodeSubKel}
                                            onValueChange={(value) => {
                                                setKodeSubKel(value);
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeKel}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Sub Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listSubKel.map((item: any) => (
                                                    <SelectItem key={item.kdsubkel} value={item.kdsubkel}>
                                                        {item.kdsubkel} - {item.nmsubkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Sub Sub Kelompok</label>
                                        <Select
                                            value={kodeSubSubKel}
                                            onValueChange={(value) => {
                                                setKodeSubSubKel(value);
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeSubKel}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Sub Sub Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listSubSubKel.map((item: any) => (
                                                    <SelectItem key={item.kdsubsubkel} value={item.kdsubsubkel}>
                                                        {item.kdsubsubkel} - {item.nmsubsubkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                {/* Index Kode Barang Input */}
                                <div className="mt-3">
                                    <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Index Kode Barang (5 digit)</label>
                                    <Input
                                        type="text"
                                        value={kodeIndex}
                                        onChange={(e) => {
                                            const value = e.target.value.replace(/\D/g, '').slice(0, 5);
                                            setKodeIndex(value);
                                        }}
                                        placeholder="00001"
                                        maxLength={5}
                                        className="w-24 rounded-lg border-gray-300 bg-white text-center font-mono text-sm dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                    <p className="mt-1 text-xs text-gray-400 dark:text-zinc-500">Contoh: 1 → 00001, 12 → 00012, 123 → 00123</p>
                                </div>
                                <div className="mt-2 text-xs text-gray-500 dark:text-zinc-400">
                                    Kodefikasi:{' '}
                                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                                        {kodeBid && kodeKel && kodeSubKel && kodeSubSubKel
                                            ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`
                                            : selectedItem?.kodefikasi_barang || '-'}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500 dark:text-zinc-400">
                                    Kode Barang:{' '}
                                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                        {kodeBid && kodeKel && kodeSubKel && kodeSubSubKel && kodeIndex
                                            ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}.${formatKodeIndex(kodeIndex)}`
                                            : selectedItem?.kode_barang || '-'}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div>
                                <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Kodefikasi Barang</label>
                                <Input
                                    type="text"
                                    value={selectedItem?.kodefikasi_barang || ''}
                                    readOnly
                                    className="rounded-xl border-gray-300 bg-gray-100 text-gray-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
                                />
                            </div>
                        )}
                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Nama Barang</label>
                            <Input
                                type="text"
                                value={data.nama_barang}
                                onChange={(e) => setData('nama_barang', e.target.value)}
                                className="rounded-xl border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:ring-blue-800/50"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Merk</label>
                            <Input
                                type="text"
                                value={data.merk}
                                onChange={(e) => setData('merk', e.target.value)}
                                className="rounded-xl border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:ring-blue-800/50"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Kategori</label>
                            <Select value={data.kategori || selectedItem?.kategori || ''} onValueChange={(value) => setData('kategori', value)}>
                                <SelectTrigger className={glassSelectTriggerClassName}>
                                    <SelectValue placeholder="Pilih Kategori" />
                                </SelectTrigger>
                                <SelectContent className={glassSelectContentClassName}>
                                    <SelectItem value="ATK">ATK</SelectItem>
                                    <SelectItem value="ARK">ARK</SelectItem>
                                    <SelectItem value="Komputer Supplies">Komputer Supplies</SelectItem>
                                    <SelectItem value="Lainnya">Lainnya</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Satuan</label>
                            <div className="relative" ref={satuanInputRef}>
                                <Input
                                    type="text"
                                    value={satuanInput}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setSatuanInput(value);
                                        setData('satuan', value);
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
                                    className="rounded-xl border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:ring-blue-800/50"
                                />
                                {showSatuanDropdown && (
                                    <div className="absolute z-50 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                                        {satuanOptions
                                            .filter((option) => option.toLowerCase().includes(satuanInput.toLowerCase()))
                                            .map((option) => (
                                                <button
                                                    key={option}
                                                    type="button"
                                                    className="flex w-full items-center px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-zinc-700"
                                                    onClick={() => {
                                                        setSatuanInput(option);
                                                        setData('satuan', option);
                                                        setShowSatuanDropdown(false);
                                                    }}
                                                >
                                                    {data.satuan === option && <CheckIcon className="mr-2 h-4 w-4 text-blue-600" />}
                                                    <span className={data.satuan === option ? 'font-medium text-blue-600' : ''}>{option}</span>
                                                </button>
                                            ))}
                                        {satuanInput && !satuanOptions.includes(satuanInput) && (
                                            <div className="border-t border-gray-200 px-3 py-2 text-xs text-gray-500 dark:border-zinc-700 dark:text-zinc-400">
                                                Tekan Enter untuk menggunakan "{satuanInput}" sebagai satuan baru
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">
                                Stok Barang
                                {selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 1 && (
                                    <span className="ml-2 text-xs font-normal text-gray-400 dark:text-zinc-500">(tidak dapat diubah)</span>
                                )}
                            </label>
                            <Input
                                type="text"
                                value={data.stok_barang === 0 ? 0 : String(data.stok_barang)}
                                onChange={(e) => {
                                    let val = e.target.value;
                                    if (val === '') {
                                        setData('stok_barang', 0);
                                        return;
                                    }
                                    val = val.replace(/^0+(\d+)/, '$1');
                                    if (!/^\d+$/.test(val)) {
                                        setData('stok_barang', 0);
                                    } else {
                                        setData('stok_barang', Number(val));
                                    }
                                }}
                                disabled={!(selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 0)}
                                className={
                                    selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 0
                                        ? 'rounded-xl border-gray-300 bg-white text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:ring-blue-800/50'
                                        : 'rounded-xl border-gray-300 bg-gray-100 text-gray-500 focus:border-gray-400 focus:ring-0 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-500 dark:focus:ring-0'
                                }
                            />
                        </div>

                        {!confirming ? (
                            <Button
                                onClick={() => {
                                    if (!hasMetadataChanges()) {
                                        toast.error('Tidak ada perubahan metadata barang. Ubah minimal satu field sebelum mengirim.');
                                        return;
                                    }
                                    setConfirming(true);
                                }}
                                className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-blue-700 hover:to-emerald-700 hover:shadow-xl"
                            >
                                {selectedItem?.flag_ditolak === 1 ? 'Konfirmasi Perbaikan' : 'Konfirmasi Perubahan'}
                            </Button>
                        ) : (
                            <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                    {selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 0
                                        ? 'Yakin ingin mengirim ulang perbaikan barang baru '
                                        : selectedItem?.flag_ditolak === 1 && selectedItem?.flag_active === 1
                                          ? 'Yakin ingin mengirim ulang perbaikan revisi '
                                          : 'Yakin ingin mengubah metadata barang '}
                                    <strong className="text-blue-600 dark:text-blue-400">{selectedItem?.nama_barang}</strong>?
                                </p>
                                <div className="flex gap-3">
                                    <Button
                                        className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 py-2.5 font-bold text-white shadow-md transition-all duration-200 hover:from-emerald-700 hover:to-emerald-800 hover:shadow-lg"
                                        onClick={handleSubmit}
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                                Memproses...
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-2">
                                                <Check className="h-4 w-4" />
                                                {selectedItem?.flag_ditolak === 1 ? 'Ya, Kirim Perbaikan' : 'Ya, Update'}
                                            </span>
                                        )}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => setConfirming(false)}
                                        className="flex-1 cursor-pointer rounded-xl border-2 border-gray-300 py-2.5 font-semibold transition-all duration-200 hover:bg-gray-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
                                    >
                                        Batal
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Modal Tambah Stok Barang */}
            <Dialog open={tambahStokOpen} onOpenChange={setTambahStokOpen}>
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            <Package className="h-6 w-6 text-emerald-600" />
                            Tambah Stok Barang
                        </DialogTitle>
                    </DialogHeader>

                    {tambahStokItem && (
                        <div className="space-y-5 pt-2">
                            <div className="rounded-2xl border border-emerald-200/50 bg-gradient-to-br from-emerald-50/80 to-green-50/80 p-5 backdrop-blur-sm dark:border-zinc-700/50 dark:from-zinc-800/80 dark:to-zinc-700/80">
                                <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-800 dark:text-gray-100">
                                    <ReceiptText /> Informasi Barang
                                </h3>
                                <div className="space-y-2.5 text-sm">
                                    <div className="flex items-center justify-between border-b border-emerald-200/30 py-2 dark:border-zinc-700/30">
                                        <span className="font-medium text-gray-600 dark:text-gray-400">Nama Barang:</span>
                                        <span className="font-bold text-gray-900 dark:text-gray-100">{tambahStokItem.nama_barang}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-emerald-200/30 py-2 dark:border-zinc-700/30">
                                        <span className="font-medium text-gray-600 dark:text-gray-400">Merk:</span>
                                        <span className="font-bold text-gray-900 dark:text-gray-100">{tambahStokItem.merk}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-b border-emerald-200/30 py-2 dark:border-zinc-700/30">
                                        <span className="font-medium text-gray-600 dark:text-gray-400">Kategori:</span>
                                        <span className="font-bold text-gray-900 dark:text-gray-100">{tambahStokItem.kategori}</span>
                                    </div>
                                    <div className="flex items-center justify-between py-2">
                                        <span className="font-medium text-gray-600 dark:text-gray-400">Stok Saat Ini:</span>
                                        <span className="bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-lg font-extrabold text-transparent">
                                            {tambahStokItem.stok_tersedia} {tambahStokItem.satuan}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    <PackagePlus /> Jumlah Penambahan Stok
                                </label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={jumlahTambahan === 0 ? '' : jumlahTambahan}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') {
                                            setJumlahTambahan(0);
                                        } else {
                                            const num = parseInt(val, 10);
                                            if (!isNaN(num) && num > 0) {
                                                setJumlahTambahan(num);
                                            }
                                        }
                                    }}
                                    placeholder="Masukkan jumlah penambahan..."
                                    className="rounded-xl border-2 border-emerald-200/50 bg-white px-4 py-3 font-medium backdrop-blur-sm transition-all duration-200 focus:ring-2 focus:ring-emerald-200 dark:border-zinc-700/50 dark:bg-zinc-900/50 dark:focus:ring-emerald-800"
                                />
                            </div>

                            {jumlahTambahan > 0 && (
                                <div className="rounded-2xl border-2 border-emerald-300/50 bg-gradient-to-r from-emerald-100 to-green-100 p-4 backdrop-blur-sm dark:border-emerald-700/50 dark:from-emerald-900/50 dark:to-green-900/50">
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            <Check className="mr-1 inline h-4 w-4 text-emerald-600" /> Total Stok Setelah Penambahan:
                                        </span>
                                        <span className="bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-xl font-extrabold text-transparent">
                                            {tambahStokItem.stok_tersedia + jumlahTambahan} {tambahStokItem.satuan}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {!confirmingTambahStok ? (
                                <Button
                                    onClick={() => setConfirmingTambahStok(true)}
                                    disabled={jumlahTambahan <= 0}
                                    className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-3 font-bold text-white shadow-md transition-all duration-200 hover:from-emerald-700 hover:to-green-700 hover:shadow-lg"
                                >
                                    <span className="flex items-center justify-center gap-2">
                                        <Rocket className="mr-1 h-4 w-4" /> Ajukan Penambahan Stok
                                    </span>
                                </Button>
                            ) : (
                                <div className="space-y-4 rounded-2xl border-2 border-blue-200/50 bg-blue-50/80 p-4 dark:border-blue-700/50 dark:bg-blue-900/20">
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                        <AlertTriangle className="mr-2 inline h-5 w-5 text-orange-600" /> Yakin ingin mengajukan penambahan{' '}
                                        <strong className="text-emerald-600 dark:text-emerald-400">
                                            {jumlahTambahan} {tambahStokItem.satuan}
                                        </strong>{' '}
                                        untuk barang <strong className="text-blue-600 dark:text-blue-400">{tambahStokItem.nama_barang}</strong>?
                                    </p>
                                    <div className="flex gap-3">
                                        <Button
                                            className="flex-1 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-3 font-bold text-white shadow-md transition-all duration-200 hover:from-emerald-700 hover:to-green-700 hover:shadow-lg"
                                            onClick={handleSubmitTambahStok}
                                        >
                                            <span className="flex items-center justify-center gap-2">
                                                <Check className="h-4 w-4" /> Ya, Ajukan
                                            </span>
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => setConfirmingTambahStok(false)}
                                            className="flex-1 cursor-pointer rounded-xl border-2 px-6 py-3 font-bold transition-all duration-200 hover:bg-gray-50 dark:hover:bg-zinc-800"
                                        >
                                            <X className="mr-1 h-4 w-4" /> Batal
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Dialog Detail Draft Barang */}
            <Dialog open={draftDialogOpen} onOpenChange={setDraftDialogOpen}>
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 bg-clip-text text-2xl font-bold text-transparent">
                            <FileEdit className="mr-2 inline h-6 w-6" /> Detail Draft Barang
                        </DialogTitle>
                    </DialogHeader>
                    {draftData ? (
                        <div className="space-y-4">
                            <div className="rounded-2xl border border-amber-200/60 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/20">
                                <h4 className="mb-3 text-sm font-semibold text-gray-800 dark:text-zinc-100">Perbandingan Sebelum dan Sesudah</h4>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full table-auto border-collapse text-sm">
                                        <thead>
                                            <tr className="border-b border-amber-200/70 dark:border-amber-800/60">
                                                <th className="px-3 py-2 text-left font-semibold">Field</th>
                                                <th className="px-3 py-2 text-left font-semibold">Sebelum</th>
                                                <th className="px-3 py-2 text-left font-semibold">Sesudah</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {[
                                                ['Nama Barang', draftData.before?.nama_barang, draftData.after?.nama_barang],
                                                ['Merk', draftData.before?.merk, draftData.after?.merk],
                                                ['Kategori', draftData.before?.kategori, draftData.after?.kategori],
                                                ['Satuan', draftData.before?.satuan, draftData.after?.satuan],
                                                ['Jumlah Barang', draftData.before?.jumlah_barang, draftData.after?.jumlah_barang],
                                            ].map(([label, beforeValue, afterValue]) => (
                                                <tr key={String(label)} className="border-b border-amber-100/80 dark:border-amber-900/40">
                                                    <td className="px-3 py-2 font-medium">{label}</td>
                                                    <td className="px-3 py-2 text-gray-600 dark:text-zinc-300">{beforeValue ?? '-'}</td>
                                                    <td className="px-3 py-2 font-semibold text-gray-900 dark:text-white">{afterValue ?? '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <table className="mb-4 min-w-full table-auto border-collapse text-sm">
                                <tbody>
                                    <tr>
                                        <td className="font-semibold">Nama Barang</td>
                                        <td>{draftData.nama_barang}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Merk</td>
                                        <td>{draftData.merk}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Kategori</td>
                                        <td>{draftData.kategori}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Satuan</td>
                                        <td>{draftData.satuan}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-semibold">Jumlah Barang</td>
                                        <td>{draftData.jumlah_barang}</td>
                                    </tr>
                                    {draftData.status_draft === 6 && (
                                        <>
                                            <tr>
                                                <td className="font-semibold">Stok Saat Ini</td>
                                                <td className="font-bold text-emerald-700">{draftData.stok_tersedia || 0}</td>
                                            </tr>
                                            <tr>
                                                <td className="font-semibold">Jumlah Penambahan</td>
                                                <td>
                                                    <Input
                                                        type="number"
                                                        min="1"
                                                        value={draftData.jumlah_tambahan || 0}
                                                        onChange={(e) => {
                                                            const val = parseInt(e.target.value, 10);
                                                            if (!isNaN(val) && val > 0) {
                                                                setDraftData({ ...draftData, jumlah_tambahan: val });
                                                            }
                                                        }}
                                                        className="w-32 bg-white dark:bg-zinc-900"
                                                    />
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="font-semibold">Total Stok Akhir</td>
                                                <td className="font-bold text-blue-700">
                                                    {(draftData.stok_tersedia || 0) + (draftData.jumlah_tambahan || 0)}
                                                </td>
                                            </tr>
                                        </>
                                    )}
                                    <tr>
                                        <td className="font-semibold">Status Draft</td>
                                        <td>
                                            {draftData.status_draft === 1
                                                ? 'Draft'
                                                : draftData.status_draft === 2
                                                  ? 'Verified'
                                                  : draftData.status_draft === 3
                                                    ? 'Approve Revisi'
                                                    : draftData.status_draft === 4
                                                      ? 'Tolak Revisi'
                                                      : draftData.status_draft === 6
                                                        ? 'Pending Penambahan Stok'
                                                        : '-'}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            {/* Tombol aksi di dalam dialog sesuai status draft */}
                            <div className="flex gap-2">
                                {/* Tombol Approve Penambahan Stok untuk status_draft = 6 */}
                                {draftData.status_draft === 6 && (
                                    <Button
                                        className="cursor-pointer rounded bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-600"
                                        size="sm"
                                        onClick={() => handleApproveTambahStok(draftData.id_barang, draftData.jumlah_tambahan || 0)}
                                    >
                                        Simpan Penambahan Stok
                                    </Button>
                                )}

                                {/* Tombol Verifikasi hanya jika flag_active = 0 */}
                                {draftData.flag_active === 0 && draftData.status_draft !== 6 && (
                                    <Button
                                        className="cursor-pointer rounded bg-gradient-to-r from-blue-600 to-emerald-600 px-3 py-1 text-white hover:from-blue-700 hover:to-emerald-700"
                                        size="sm"
                                        onClick={() => handleVerifikasi(draftData.id_barang)}
                                    >
                                        Verifikasi
                                    </Button>
                                )}

                                {/* Tombol Approve hanya jika flag_active = 1 dan flag_revisi = 1 */}
                                {draftData.flag_active === 1 && draftData.flag_revisi === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-600"
                                        size="sm"
                                        onClick={() => handleApproveRevisi(draftData.id_barang)}
                                    >
                                        Setujui
                                    </Button>
                                )}
                                {/* Tombol Tolak pengajuan awal hanya jika flag_active = 0 dan status_draft = 1 */}
                                {draftData.flag_active === 0 && draftData.status_draft === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-red-700 px-3 py-1 text-white hover:bg-red-600"
                                        size="sm"
                                        onClick={() => handleRejectTambah(draftData.id_barang)}
                                    >
                                        Tolak Pengajuan
                                    </Button>
                                )}

                                {/* Tombol Tolak revisi hanya jika flag_active = 1 dan flag_revisi = 1 */}
                                {draftData.flag_active === 1 && draftData.flag_revisi === 1 && (
                                    <Button
                                        className="cursor-pointer rounded bg-red-700 px-3 py-1 text-white hover:bg-red-600"
                                        size="sm"
                                        onClick={() => handleRejectRevisi(draftData.id_barang)}
                                    >
                                        Tolak Revisi
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="py-4 text-center">Tidak ada data draft barang.</div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Upload Foto Barang */}
            <Dialog open={uploadFotoOpen} onOpenChange={setUploadFotoOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-2xl font-bold text-transparent">
                            {uploadFotoItem?.foto_barang ? (
                                <>
                                    <ImageUp className="mr-2 inline h-6 w-6" /> Perbarui Foto Barang
                                </>
                            ) : (
                                <>
                                    <Camera className="mr-2 inline h-6 w-6" /> Upload Foto Barang
                                </>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    {uploadFotoItem && (
                        <div className="space-y-6 pt-2">
                            {/* Informasi Barang */}
                            <div className="rounded-2xl border border-gray-200/50 bg-gradient-to-br from-purple-50/80 to-blue-50/80 p-5 backdrop-blur-sm dark:border-zinc-700/50 dark:from-zinc-800/80 dark:to-zinc-700/80">
                                <div className="space-y-3">
                                    <div>
                                        <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">
                                            Nama Barang
                                        </p>
                                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{uploadFotoItem.nama_barang}</p>
                                    </div>
                                    {uploadFotoItem.merk && (
                                        <div>
                                            <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">Merk</p>
                                            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">{uploadFotoItem.merk}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Input File */}
                            <div className="space-y-3">
                                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Pilih Foto <span className="text-red-500">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/gif"
                                        onChange={handleFotoChange}
                                        className="block w-full rounded-xl border-2 border-gray-300 bg-white px-4 py-3 text-sm font-medium backdrop-blur-sm transition-all duration-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 focus:outline-none dark:border-gray-600/50 dark:bg-zinc-900/50 dark:text-gray-100 dark:focus:ring-purple-800"
                                        disabled={uploadingFoto}
                                    />
                                </div>
                                <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                                    <FileText className="mr-1 inline h-4 w-4" /> Tipe file: JPEG, PNG, GIF (max 8MB)
                                </p>
                            </div>

                            {/* Preview Foto */}
                            {fotoPreview && (
                                <div className="space-y-3">
                                    <p className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Preview Foto:</p>
                                    <div className="relative overflow-hidden rounded-2xl border-2 border-purple-200/50 bg-gradient-to-br from-purple-50 to-blue-50 p-4 shadow-lg dark:border-purple-700/50 dark:from-zinc-900 dark:to-zinc-800">
                                        <img src={fotoPreview} alt="Preview" className="h-80 w-full rounded-xl object-contain" />
                                    </div>
                                </div>
                            )}

                            {/* Tombol Aksi */}
                            <div className="flex justify-end gap-3 border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                                <Button
                                    variant="outline"
                                    className="rounded-xl border-2 px-6 py-3 font-semibold transition-all duration-200 hover:bg-gray-50 dark:hover:bg-zinc-800"
                                    onClick={() => {
                                        setUploadFotoOpen(false);
                                        setFotoPreview(null);
                                        if (fileInputRef.current) {
                                            fileInputRef.current.value = '';
                                        }
                                    }}
                                    disabled={uploadingFoto}
                                >
                                    Batal
                                </Button>
                                <Button
                                    className="cursor-pointer rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white shadow-md transition-all duration-200 hover:from-purple-700 hover:to-blue-700 hover:shadow-lg"
                                    onClick={handleSubmitUploadFoto}
                                    disabled={uploadingFoto || !fotoPreview}
                                >
                                    {uploadingFoto ? (
                                        <>
                                            <svg
                                                className="mr-2 -ml-1 inline h-5 w-5 animate-spin text-white"
                                                xmlns="http://www.w3.org/2000/svg"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                ></path>
                                            </svg>
                                            Mengunggah...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-1 h-4 w-4" /> Simpan Foto
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal View Foto Barang */}
            <Dialog open={viewFotoOpen} onOpenChange={setViewFotoOpen}>
                <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-clip-text text-2xl font-bold text-transparent">
                            <Camera className="mr-2 inline h-6 w-6" /> Foto Barang
                        </DialogTitle>
                    </DialogHeader>

                    {viewFotoItem && (
                        <div className="space-y-6 pt-2">
                            {/* Informasi Barang */}
                            <div className="rounded-2xl border border-gray-200/50 bg-white p-5 backdrop-blur-sm dark:border-zinc-700/50 dark:bg-gradient-to-br dark:from-zinc-800/80 dark:to-zinc-700/80">
                                <div className="space-y-3">
                                    <div>
                                        <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">
                                            Nama Barang
                                        </p>
                                        <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{viewFotoItem.nama_barang}</p>
                                    </div>
                                    {viewFotoItem.merk && (
                                        <div>
                                            <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400">Merk</p>
                                            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">{viewFotoItem.merk}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Foto Barang */}
                            {viewFotoItem.foto_barang && (
                                <div className="space-y-3">
                                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Foto Produk:</p>
                                    <div className="relative overflow-hidden rounded-2xl border-2 border-gray-200/50 bg-white p-4 shadow-lg dark:border-zinc-700/50 dark:bg-gradient-to-br dark:from-zinc-900 dark:to-zinc-800">
                                        <img
                                            src={`/storage/${viewFotoItem.foto_barang}`}
                                            alt={viewFotoItem.nama_barang}
                                            className="h-[32rem] w-full rounded-xl object-contain"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Tombol Tutup */}
                            <div className="flex justify-end border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                                <Button
                                    className="cursor-pointer rounded-xl bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-3 font-semibold text-white shadow-md transition-all duration-200 hover:from-gray-700 hover:to-gray-800 hover:shadow-lg"
                                    onClick={() => setViewFotoOpen(false)}
                                >
                                    <X className="mr-2 h-5 w-5" />
                                    Tutup
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Atur Kodefikasi (Verifikator Only) */}
            <Dialog open={kodefikasiModalOpen} onOpenChange={setKodefikasiModalOpen}>
                <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                        <DialogTitle className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-2xl font-bold text-transparent">
                            Atur Kodefikasi Barang
                        </DialogTitle>
                    </DialogHeader>

                    {kodefikasiItem && (
                        <div className="space-y-5 py-4">
                            {/* Info Barang (Read-only) */}
                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                                <h4 className="mb-3 text-sm font-semibold text-gray-700 dark:text-zinc-300">Informasi Barang</h4>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 dark:text-zinc-400">Nama Barang:</span>
                                        <span className="font-medium text-gray-900 dark:text-zinc-100">{kodefikasiItem.nama_barang}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 dark:text-zinc-400">Merk:</span>
                                        <span className="font-medium text-gray-900 dark:text-zinc-100">{kodefikasiItem.merk}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 dark:text-zinc-400">Kategori:</span>
                                        <span className="font-medium text-gray-900 dark:text-zinc-100">{kodefikasiItem.kategori}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 dark:text-zinc-400">Satuan:</span>
                                        <span className="font-medium text-gray-900 dark:text-zinc-100">{kodefikasiItem.satuan}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500 dark:text-zinc-400">Stok Tersedia:</span>
                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                            {kodefikasiItem.stok_tersedia} {kodefikasiItem.satuan}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Kodefikasi Dropdowns */}
                            <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-800 dark:bg-indigo-900/20">
                                <label className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Konfigurasi Kodefikasi</label>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Bidang</label>
                                        <Select
                                            value={kodeBid}
                                            onValueChange={(value) => {
                                                setKodeBid(value);
                                                setKodeKel('');
                                                setKodeSubKel('');
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Bidang" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listBid.map((item: any) => (
                                                    <SelectItem key={item.kdbid} value={item.kdbid}>
                                                        {item.kdbid} - {item.nmbid}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Kelompok</label>
                                        <Select
                                            value={kodeKel}
                                            onValueChange={(value) => {
                                                setKodeKel(value);
                                                setKodeSubKel('');
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeBid}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listKel.map((item: any) => (
                                                    <SelectItem key={item.kdkel} value={item.kdkel}>
                                                        {item.kdkel} - {item.nmkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Sub Kelompok</label>
                                        <Select
                                            value={kodeSubKel}
                                            onValueChange={(value) => {
                                                setKodeSubKel(value);
                                                setKodeSubSubKel('');
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeKel}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Sub Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listSubKel.map((item: any) => (
                                                    <SelectItem key={item.kdsubkel} value={item.kdsubkel}>
                                                        {item.kdsubkel} - {item.nmsubkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Sub Sub Kelompok</label>
                                        <Select
                                            value={kodeSubSubKel}
                                            onValueChange={(value) => {
                                                setKodeSubSubKel(value);
                                                setPendingKode(null);
                                            }}
                                            disabled={!kodeSubKel}
                                        >
                                            <SelectTrigger className={glassSelectTriggerClassName}>
                                                <SelectValue placeholder="Pilih Sub Sub Kelompok" />
                                            </SelectTrigger>
                                            <SelectContent className={glassSelectContentClassName}>
                                                {listSubSubKel.map((item: any) => (
                                                    <SelectItem key={item.kdsubsubkel} value={item.kdsubsubkel}>
                                                        {item.kdsubsubkel} - {item.nmsubsubkel}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                {/* Index Kode Barang Input */}
                                <div className="mt-3">
                                    <label className="mb-1 block text-xs text-gray-600 dark:text-zinc-400">Index Kode Barang (5 digit)</label>
                                    <Input
                                        type="text"
                                        value={kodeIndex}
                                        onChange={(e) => {
                                            const value = e.target.value.replace(/\D/g, '').slice(0, 5);
                                            setKodeIndex(value);
                                        }}
                                        placeholder="00001"
                                        maxLength={5}
                                        className="w-24 rounded-lg border-gray-300 bg-white text-center font-mono text-sm dark:border-zinc-700 dark:bg-zinc-900"
                                    />
                                    <p className="mt-1 text-xs text-gray-400 dark:text-zinc-500">Contoh: 1 → 00001, 12 → 00012, 123 → 00123</p>
                                </div>
                                <div className="mt-2 text-xs text-gray-500 dark:text-zinc-400">
                                    Kodefikasi:{' '}
                                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                        {kodeBid && kodeKel && kodeSubKel && kodeSubSubKel
                                            ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`
                                            : kodefikasiItem?.kodefikasi_barang || '-'}
                                    </span>
                                </div>
                                <div className="text-xs text-gray-500 dark:text-zinc-400">
                                    Kode Barang:{' '}
                                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                        {kodeBid && kodeKel && kodeSubKel && kodeSubSubKel && kodeIndex
                                            ? `1.${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}.${formatKodeIndex(kodeIndex)}`
                                            : kodefikasiItem?.kode_barang || '-'}
                                    </span>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            {!confirmingKodefikasi ? (
                                <Button
                                    onClick={() => setConfirmingKodefikasi(true)}
                                    disabled={!kodeBid || !kodeKel || !kodeSubKel || !kodeSubSubKel}
                                    className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl disabled:opacity-50"
                                >
                                    Simpan Kodefikasi
                                </Button>
                            ) : (
                                <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-900/20">
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                        Yakin ingin mengubah kodefikasi barang{' '}
                                        <strong className="text-indigo-600 dark:text-indigo-400">{kodefikasiItem?.nama_barang}</strong>?
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-zinc-400">
                                        Kodefikasi akan diubah menjadi:{' '}
                                        <span className="font-mono font-semibold text-indigo-600">
                                            1.{kodeBid}.{kodeKel}.{kodeSubKel}.{kodeSubSubKel}
                                        </span>
                                    </p>
                                    {kodeIndex && (
                                        <p className="text-xs text-gray-500 dark:text-zinc-400">
                                            Kode Barang akan diubah menjadi:{' '}
                                            <span className="font-mono font-semibold text-emerald-600">
                                                1.{kodeBid}.{kodeKel}.{kodeSubKel}.{kodeSubSubKel}.{formatKodeIndex(kodeIndex)}
                                            </span>
                                        </p>
                                    )}
                                    <div className="flex gap-3">
                                        <Button
                                            className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 py-2.5 font-bold text-white shadow-md transition-all duration-200 hover:from-emerald-700 hover:to-emerald-800 hover:shadow-lg"
                                            onClick={handleSubmitKodefikasiOnly}
                                        >
                                            <span className="flex items-center gap-2">
                                                <Check className="h-4 w-4" />
                                                Ya, Simpan
                                            </span>
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => setConfirmingKodefikasi(false)}
                                            className="flex-1 cursor-pointer rounded-xl border-2 border-gray-300 py-2.5 font-semibold transition-all duration-200 hover:bg-gray-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
                                        >
                                            Batal
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Konfirmasi Hapus Barang Ditolak */}
            <Dialog open={confirmingDeleteRejected} onOpenChange={setConfirmingDeleteRejected}>
                <DialogContent className="max-w-sm rounded-3xl border border-red-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-red-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-red-200/50 pb-4 dark:border-red-700/50">
                        <DialogTitle className="flex items-center gap-3 text-xl font-bold text-red-600 dark:text-red-400">
                            <AlertTriangle className="h-6 w-6" />
                            Konfirmasi Hapus Barang
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="rounded-xl border border-red-200/50 bg-red-50 p-4 dark:border-red-800/50 dark:bg-red-900/20">
                            <p className="text-sm text-gray-700 dark:text-gray-300">Apakah Anda yakin ingin menghapus barang ditolak berikut?</p>
                            {itemToDeleteRejected && (
                                <div className="mt-3 space-y-2 rounded-lg bg-white p-3 dark:bg-zinc-900">
                                    <p className="text-xs font-medium text-gray-500 uppercase dark:text-gray-400">Nama Barang</p>
                                    <p className="font-semibold text-gray-900 dark:text-gray-100">{itemToDeleteRejected.nama_barang}</p>
                                    <p className="text-xs font-medium text-gray-500 uppercase dark:text-gray-400">Merk</p>
                                    <p className="text-gray-700 dark:text-gray-300">{itemToDeleteRejected.merk}</p>
                                </div>
                            )}
                            <p className="mt-3 text-xs text-red-700 dark:text-red-300">
                                Tindakan ini tidak dapat dibatalkan. Barang akan dihapus dari sistem.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-3 border-t border-red-200/50 pt-4 dark:border-red-700/50">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setConfirmingDeleteRejected(false);
                                setItemToDeleteRejected(null);
                            }}
                            className="flex-1 cursor-pointer rounded-xl border-2 border-gray-300 py-2.5 font-semibold transition-all duration-200 hover:bg-gray-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
                        >
                            Batal
                        </Button>
                        <Button
                            className="flex-1 cursor-pointer rounded-xl bg-gradient-to-r from-red-600 to-rose-600 py-2.5 font-bold text-white shadow-md transition-all duration-200 hover:from-red-700 hover:to-rose-700 hover:shadow-lg"
                            onClick={confirmDeleteRejectedItem}
                        >
                            <span className="flex items-center justify-center gap-2">
                                <Trash2 className="h-4 w-4" />
                                Ya, Hapus
                            </span>
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={showNotificationRejectedAction} onOpenChange={setShowNotificationRejectedAction}>
                <DialogContent className="max-w-md rounded-3xl border border-amber-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-amber-700/50 dark:bg-zinc-800/95">
                    <DialogHeader className="border-b border-amber-200/50 pb-4 dark:border-amber-700/50">
                        <DialogTitle className="flex items-center gap-3 text-xl font-bold text-amber-700 dark:text-amber-300">
                            <AlertTriangle className="h-6 w-6" />
                            Perbaiki atau Hapus Barang
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                            Pengajuan barang baru ini ditolak. Pilih tindakan lanjutan untuk barang terkait.
                        </p>

                        {notificationActionItem && (
                            <div className="rounded-xl border border-amber-200/50 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-900/20">
                                <p className="text-xs font-medium text-amber-700 uppercase dark:text-amber-300">Barang Terkait</p>
                                <p className="mt-2 font-semibold text-gray-900 dark:text-gray-100">{notificationActionItem.nama_barang}</p>
                                <p className="text-sm text-gray-600 dark:text-gray-300">Merk: {notificationActionItem.merk || '-'}</p>
                                <div className="mt-3 rounded-lg border border-amber-200/60 bg-white/80 p-3 dark:border-amber-700/50 dark:bg-zinc-900/70">
                                    <p className="text-xs font-medium text-amber-700 uppercase dark:text-amber-300">Alasan Penolakan</p>
                                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{notificationRejectedReason || '-'}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3 border-t border-amber-200/50 pt-4 dark:border-amber-700/50">
                        <Button
                            variant="outline"
                            onClick={handleNotificationRepairChoice}
                            className="flex-1 cursor-pointer rounded-xl border-2 border-amber-300 py-2.5 font-semibold transition-all duration-200 hover:bg-amber-50 dark:border-amber-700 dark:hover:bg-amber-900/20"
                        >
                            Perbaiki
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleNotificationDeleteChoice}
                            className="flex-1 cursor-pointer rounded-xl py-2.5 font-bold"
                        >
                            Hapus
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
