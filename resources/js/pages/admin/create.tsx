import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FormSelect } from '@/components/ui/form-components';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { PageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Label } from '@radix-ui/react-dropdown-menu';
import { AlertTriangle, Check, CheckCircle, Package, Siren, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

export default function CreateItem() {
    const { props } = usePage<PageProps>();
    const breadcrumbs = [
        ...(props.auth?.user?.role === 'Admin'
            ? [
                  { title: 'Admin', href: '/admin' },
                  { title: 'Persediaan', href: '/stok-barang' },
                  { title: 'Tambah Barang Persediaan', href: '/admin/create' },
              ]
            : [
                  { title: 'Persediaan', href: '/stok-barang' },
                  { title: 'Tambah Barang Persediaan', href: '/admin/create' },
              ]),
    ];
    // Fungsi submitForm: validasi route dan submit data
    const submitForm = () => {
        const payload = { ...data };
        // Gabungkan kodefikasi
        payload.kodefikasi_barang = `${kodeBid}.${kodeKel}.${kodeSubKel}.${kodeSubSubKel}`;
        // Jika operator/admin dan barang sudah ada di database, set flag_revisi = 1
        const userRole = props.auth?.user?.role || 'User';
        if ((userRole === 'Admin' || userRole === 'Operator') && (data as any).id_barang) {
            (payload as any).flag_revisi = 1;
        }
        payload.kategori = data.kategori;
        payload.satuan = data.satuan;
        const encryptedPayload = btoa(JSON.stringify(payload));

        // Validasi route Ziggy
        let routeUrl = '';
        try {
            routeUrl = route('persediaan.store', { data: encryptedPayload });
        } catch (_err) {
            toast.error('Route persediaan.store tidak ditemukan di Ziggy!');
            return;
        }

        router.post(routeUrl, payload, {
            onSuccess: async (e) => {
                console.log('Response:', e);
                if (e?.props?.error) {
                    toast.error(String(e.props.error));
                    return;
                }

                // Jika ada foto yang dipilih, upload setelah barang berhasil disimpan
                if (fileInputRef.current?.files?.[0]) {
                    try {
                        setUploadingFoto(true);
                        const formData = new FormData();

                        // Ambil id_barang dari response atau dari data terbaru
                        // Kita perlu query barang yang baru disimpan
                        const checkRes = await fetch(
                            route('barang.detail') + `?nama=${encodeURIComponent(data.nama_barang)}` + `&merk=${encodeURIComponent(data.merk)}`,
                        );
                        const barangDetail = await checkRes.json();

                        if (barangDetail.data?.id_barang) {
                            formData.append('id_barang', String(barangDetail.data.id_barang));
                            formData.append('foto', fileInputRef.current.files[0]);

                            const uploadRes = await fetch(route('persediaan.upload_foto'), {
                                method: 'POST',
                                headers: {
                                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                                },
                                body: formData,
                            });

                            const uploadResult = await uploadRes.json();
                            if (uploadResult.success) {
                                toast.success('Barang berhasil disimpan dengan foto');
                            } else {
                                toast.warning('Barang disimpan tetapi gagal upload foto: ' + uploadResult.message);
                            }
                        }
                    } catch (error) {
                        toast.warning('Barang disimpan tetapi gagal upload foto: ' + (error instanceof Error ? error.message : 'Unknown error'));
                    } finally {
                        setUploadingFoto(false);
                    }
                } else {
                    toast.success('Barang berhasil disimpan');
                }

                setData(initialData);
                setKodeBid('');
                setKodeKel('');
                setKodeSubKel('');
                setKodeSubSubKel('');
                setFotoPreview(null);
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
            },
            onError: (err) => {
                console.error('Error:', err);
                if (String(err?.status) === '422' && err?.errors) {
                    // Tampilkan error validasi
                    Object.values(err.errors).forEach((msgArr) => {
                        if (Array.isArray(msgArr)) {
                            msgArr.forEach((msg) => toast.error(msg));
                        } else {
                            toast.error(msgArr);
                        }
                    });
                } else {
                    toast.error('Gagal menyimpan barang: ' + (err?.error || 'Unknown error'));
                }
            },
        });
    };
    const initialForm = {
        kodefikasi_barang: '',
        nama_barang: '',
        merk: '',
        kategori: '',
        satuan: '',
        stok_barang: 0,
        stok_booking: 0,
        stok_tersedia: 0,
    };
    // State untuk dialog kodefikasi
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [showKodeDialog, setShowKodeDialog] = useState(false);
    const [kodeBid, setKodeBid] = useState('');
    const [kodeKel, setKodeKel] = useState('');
    const [kodeSubKel, setKodeSubKel] = useState('');
    const [kodeSubSubKel, setKodeSubSubKel] = useState('');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [nmSubSubKel, setNmSubSubKel] = useState('');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [listBid, setListBid] = useState([]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [listKel, setListKel] = useState([]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [listSubKel, setListSubKel] = useState([]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [listSubSubKel, setListSubSubKel] = useState([]);
    // State untuk upload foto
    const [fotoPreview, setFotoPreview] = useState<string | null>(null);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [uploadingFoto, setUploadingFoto] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // State for satuan combobox (editable dropdown with database options)
    const [satuanOptions, setSatuanOptions] = useState<string[]>([]);
    const [satuanInput, setSatuanInput] = useState('');
    const [showSatuanDropdown, setShowSatuanDropdown] = useState(false);
    const satuanInputRef = useRef<HTMLDivElement>(null);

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
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Fetch kodefikasi dari backend saat dialog dibuka
    useEffect(() => {
        if (showKodeDialog) {
            fetch(route('kodefikasi.bid'))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListBid(decoded);
                });
        }
    }, [showKodeDialog]);
    useEffect(() => {
        if (kodeBid) {
            fetch(route('kodefikasi.kel', { kdbid: kodeBid }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListKel(decoded);
                });
        }
    }, [kodeBid]);
    useEffect(() => {
        if (kodeBid && kodeKel) {
            fetch(route('kodefikasi.subkel', { kdbid: kodeBid, kdkel: kodeKel }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListSubKel(decoded);
                });
        }
    }, [kodeBid, kodeKel]);
    useEffect(() => {
        if (kodeBid && kodeKel && kodeSubKel) {
            fetch(route('kodefikasi.subsubkel', { kdbid: kodeBid, kdkel: kodeKel, kdsubkel: kodeSubKel }))
                .then((res) => res.json())
                .then((res) => {
                    const decoded = JSON.parse(atob(res.data));
                    setListSubSubKel(decoded);
                });
        }
    }, [kodeBid, kodeKel, kodeSubKel]);

    const [initialData] = useState(initialForm);
    const { data, setData, errors, processing } = useForm(initialForm);

    // Auto-update stok_tersedia
    const handleStokChange = (field: 'stok_barang' | 'stok_tersedia', value: number) => {
        const updated = {
            ...data,
            [field]: value,
        };
        updated.stok_tersedia = Math.max(0, updated.stok_barang - updated.stok_booking);
        setData(updated);
    };

    // Handler perubahan file input foto
    const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validasi ukuran file (max 2MB)
        if (file.size > 2048 * 1024) {
            toast.error('Ukuran file tidak boleh lebih dari 2MB');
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

    // Handler hapus preview foto
    const handleRemoveFoto = () => {
        setFotoPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!data.nama_barang && !data.merk) return;

        try {
            // Cek apakah barang sudah ada
            const res = await fetch(
                route('barang.detail') + `?nama=${encodeURIComponent(data.nama_barang)}` + `&merk=${encodeURIComponent(data.merk)}`,
            );
            const existing = await res.json();

            // // Validasi draft revisi masih aktif
            // const draftRes = await fetch(
            //     route('barang.draft_status') + `?nama_barang=${encodeURIComponent(data.nama_barang)}` + `&merk=${encodeURIComponent(data.merk)}`,
            // );
            // const draft = await draftRes.json();

            // if (draft && draft.status_draft === 1) {
            //     setShowWarning(true); // Tampilkan dialog error
            //     return;
            // }

            // if (!existing.error && (existing.kategori !== data.kategori || existing.satuan !== data.satuan)) {
            //     setShowWarning(true); // Tampilkan popup konfirmasi
            //     return;
            // }

            if (existing.data) {
                setShowWarning(true); // Tampilkan popup konfirmasi
                return;
            }

            // Lanjut submit form
            submitForm();
        } catch (err) {
            console.error('Gagal validasi barang:', err);
            submitForm(); // Tetap submit jika gagal fetch
        }
    };

    const [suggestions, setSuggestions] = useState<{ nama_barang: string; merk: string }[]>([]);

    const [showWarning, setShowWarning] = useState(false);
    const [showDraftError, setShowDraftError] = useState(false);

    const fetchSuggestions = async (namaBarang: string, merk: string) => {
        if (!namaBarang && !merk) return setSuggestions([]);

        const params = new URLSearchParams();
        if (namaBarang) params.append('nama_barang', namaBarang);
        if (merk) params.append('merk', merk);
        try {
            const res = await fetch(`${route('barang.autocomplete')}?${params.toString()}`);
            const data: { nama_barang: string; merk: string }[] = await res.json();
            setSuggestions(data);
        } catch (err) {
            console.error('Gagal mengambil saran barang:', err);
        }
    };

    const debouncedNama = useDebounce(data.nama_barang);
    const debouncedMerk = useDebounce(data.merk);

    useEffect(() => {
        if (!debouncedNama && !debouncedMerk) return;

        const fetchDetail = async () => {
            try {
                const res = await fetch(
                    route('barang.exists') + `?nama=${encodeURIComponent(debouncedNama)}` + `&merk=${encodeURIComponent(debouncedMerk)}`,
                );
                const { exists } = await res.json();

                if (!exists) {
                    return;
                }

                const detailRes = await fetch(
                    route('barang.detail') + `?nama=${encodeURIComponent(debouncedNama)}` + `&merk=${encodeURIComponent(debouncedMerk)}`,
                );
                if (!detailRes.ok) return;

                const detail = await detailRes.json();
                setData((prev) => ({
                    ...prev,
                    kategori: detail.kategori,
                    satuan: detail.satuan,
                    stok_barang: detail.stok_barang,
                    stok_tersedia: detail.stok_tersedia,
                    stok_booking: detail.stok_booking,
                }));
            } catch (err) {
                console.error('Gagal verifikasi atau fetch detail:', err);
            }
        };

        fetchDetail();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [debouncedNama, debouncedMerk]);

    function useDebounce<T>(value: T, delay = 500): T {
        const [debounced, setDebounced] = useState(value);

        useEffect(() => {
            const handler = setTimeout(() => setDebounced(value), delay);
            return () => clearTimeout(handler);
        }, [value, delay]);

        return debounced;
    }

    const [activeField, setActiveField] = useState<'nama_barang' | 'merk' | null>(null);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tambah Barang Persediaan" />

            <PageHeader icon={Package} title="Tambah Barang Persediaan" description="Tambahkan barang baru ke inventaris persediaan" />

            <div className="space-y-6">
                <form onSubmit={handleSubmit}>
                    <div className="glass-card bubble-shadow space-y-6 rounded-xl border border-white/30 p-6 dark:border-white/10">
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            {/* Nama Barang */}
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Nama Barang</label>
                                <Input
                                    type="text"
                                    value={data.nama_barang}
                                    onFocus={() => setActiveField('nama_barang')}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setData('nama_barang', value);
                                        fetchSuggestions(value, data.merk);
                                    }}
                                    autoComplete="off"
                                    className="rounded-lg border border-gray-300 bg-white text-gray-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                />
                                {activeField === 'nama_barang' && suggestions.length > 0 && (
                                    <ul className="mt-1 rounded border border-gray-300 bg-white text-sm shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
                                        {[...new Set(suggestions.map((item) => item.nama_barang))].map((nama, index) => (
                                            <li
                                                key={`nama-${nama}-${index}`}
                                                className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-zinc-700"
                                                onClick={() => {
                                                    setData('nama_barang', nama);
                                                    setSuggestions([]);
                                                }}
                                            >
                                                {nama}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <InputError message={errors.nama_barang} className="mt-1" />
                            </div>

                            {/* Merk */}
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Merk</label>
                                <Input
                                    type="text"
                                    value={data.merk}
                                    onFocus={() => setActiveField('merk')}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setData('merk', value);
                                        fetchSuggestions(data.nama_barang, value);
                                    }}
                                    autoComplete="off"
                                    className="rounded-lg border border-gray-300 bg-white text-gray-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                />
                                {activeField === 'merk' && suggestions.length > 0 && (
                                    <ul className="mt-1 rounded border border-gray-300 bg-white text-sm shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
                                        {[...new Set(suggestions.map((item) => item.merk))].map((merk, index) => (
                                            <li
                                                key={`merk-${merk}-${index}`}
                                                className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-zinc-700"
                                                onClick={() => {
                                                    setData('merk', merk);
                                                    setSuggestions([]);
                                                }}
                                            >
                                                {merk}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <InputError message={errors.merk} className="mt-1" />
                            </div>

                            {/* Kategori */}
                            <FormSelect
                                label="Kategori"
                                value={data.kategori}
                                onChange={(value) => setData('kategori', value)}
                                options={[
                                    { value: 'ATK', label: 'ATK' },
                                    { value: 'ARK', label: 'ARK' },
                                    { value: 'Komputer Supplies', label: 'Komputer Supplies' },
                                    { value: 'Lainnya', label: 'Lainnya' },
                                ]}
                                placeholder="Pilih Kategori"
                            />
                            {errors.kategori && <InputError message={errors.kategori} className="mt-1" />}

                            {/* Satuan */}
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Satuan</label>
                                <div className="relative" ref={satuanInputRef}>
                                    <Input
                                        type="text"
                                        value={satuanInput || data.satuan}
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
                                                .filter((option) => option.toLowerCase().includes((satuanInput || data.satuan || '').toLowerCase()))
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
                                                        {data.satuan === option && <Check className="mr-2 h-4 w-4 text-blue-600" />}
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
                            {errors.satuan && <InputError message={errors.satuan} className="mt-1" />}

                            {/* Stok Barang */}
                            <div>
                                <label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-200">Stok Barang</label>
                                <Input
                                    type="number"
                                    value={data.stok_barang === 0 ? '0' : String(data.stok_barang).replace(/^0+(\d)/, '$1')}
                                    onChange={(e) => {
                                        let val = e.target.value;
                                        // Jika lebih dari satu digit dan bukan 0, hilangkan leading zero
                                        if (val.length > 1 && val.startsWith('0')) {
                                            val = val.replace(/^0+/, '');
                                            if (val === '') val = '0';
                                        }
                                        // Jika kosong, jadikan 0
                                        if (val === '') val = '0';
                                        handleStokChange('stok_barang', Number(val));
                                    }}
                                    className="rounded-lg border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                                />
                                <InputError message={errors.stok_barang} className="mt-1" />
                            </div>

                            {/* Foto Barang (Opsional) */}
                            <div className="col-span-1 md:col-span-2">
                                <Label className="mb-1 block text-sm font-semibold text-gray-700 dark:text-zinc-200">
                                    Foto Barang <span className="text-gray-500">(Opsional)</span>
                                </Label>
                                <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 dark:border-zinc-600 dark:bg-zinc-700">
                                    <div className="flex flex-col items-center justify-center text-center">
                                        <Upload className="mb-2 h-8 w-8 text-blue-600 dark:text-zinc-400" />
                                        <label className="block w-full cursor-pointer">
                                            <span className="text-sm font-medium text-gray-700 dark:text-zinc-200">
                                                Klik untuk memilih atau drag & drop
                                            </span>
                                            <Input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/gif"
                                                onChange={handleFotoChange}
                                                className="hidden"
                                            />
                                        </label>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Tipe file: JPEG, PNG, GIF (max 2MB)</p>
                                    </div>
                                </div>

                                {/* Preview Foto */}
                                {fotoPreview && (
                                    <div className="mt-3 space-y-2">
                                        <p className="text-sm font-medium text-gray-900 dark:text-zinc-200">Preview Foto:</p>
                                        <div className="relative rounded-lg border border-gray-300 bg-gray-50 p-2 dark:border-zinc-600 dark:bg-zinc-700">
                                            <img src={fotoPreview} alt="Preview" className="h-40 w-full rounded object-contain" />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                onClick={handleRemoveFoto}
                                                className="absolute top-2 right-2"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex gap-2 pt-4">
                            <Button
                                className="cursor-pointer rounded-lg bg-emerald-800 px-6 py-2 font-semibold text-white hover:bg-emerald-900"
                                type="submit"
                                onClick={handleSubmit}
                                disabled={processing}
                            >
                                {processing ? 'Menyimpan...' : 'Simpan Barang'}
                            </Button>
                        </div>
                    </div>
                </form>

                {/* Dialog konfirmasi perubahan */}
                <Dialog open={showWarning} onOpenChange={setShowWarning}>
                    <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                        <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                            <DialogTitle className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-2xl font-bold text-transparent">
                                <span className="flex items-center gap-2">
                                    <AlertTriangle className="h-6 w-6 text-orange-600" />
                                    Konfirmasi Perubahan
                                </span>
                            </DialogTitle>
                            <DialogDescription className="pt-3 font-medium text-gray-700 dark:text-gray-300">
                                Nama barang <strong className="text-amber-600 dark:text-amber-400">{data.nama_barang}</strong> dengan merk{' '}
                                <strong className="text-amber-600 dark:text-amber-400">{data.merk}</strong> sudah pernah digunakan. Jika ingin merubah
                                detail barang silahkan edit melalui menu <strong>Stok Persediaan</strong>
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="flex justify-end gap-3 border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                            <Button
                                className="cursor-pointer rounded-xl border-2 px-6 py-2.5 font-semibold transition-all duration-200 hover:bg-gray-50 dark:hover:bg-zinc-800"
                                variant="outline"
                                onClick={() => setShowWarning(false)}
                            >
                                <X className="mr-1 h-4 w-4" /> Batalkan
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Dialog error draft revisi masih aktif */}
                <Dialog open={showDraftError} onOpenChange={setShowDraftError}>
                    <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-3xl border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-700/50 dark:bg-zinc-800/95">
                        <DialogHeader className="border-b border-gray-200/50 pb-4 dark:border-zinc-700/50">
                            <DialogTitle className="bg-gradient-to-r from-red-600 to-red-700 bg-clip-text text-2xl font-bold text-transparent">
                                <Siren /> Perubahan Ditolak
                            </DialogTitle>
                            <DialogDescription className="pt-3 font-medium text-gray-700 dark:text-gray-300">
                                Barang <strong className="text-red-600 dark:text-red-400">{data.nama_barang}</strong> dengan merk{' '}
                                <strong className="text-red-600 dark:text-red-400">{data.merk}</strong> masih dalam proses revisi.
                                <br />
                                Anda tidak dapat melakukan perubahan data sampai revisi selesai diverifikasi.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="flex justify-end gap-3 border-t border-gray-200/50 pt-4 dark:border-zinc-700/50">
                            <Button
                                className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:from-blue-700 hover:to-emerald-700 hover:shadow-lg"
                                onClick={() => setShowDraftError(false)}
                            >
                                <CheckCircle className="mr-1 h-4 w-4" /> Tutup
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </AppLayout>
    );
}
