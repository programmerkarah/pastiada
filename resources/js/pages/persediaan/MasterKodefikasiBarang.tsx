import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, BookType, Boxes, ChevronDown, FolderTree, Layers3, LibraryBig, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type Bidang = {
    kdbid: string;
    nmbid: string;
};

type Kelompok = {
    kdbid: string;
    kdkel: string;
    nmkel: string;
};

type SubKelompok = {
    kdbid: string;
    kdkel: string;
    kdsubkel: string;
    nmsubkel: string;
};

type SubSubKelompok = {
    kdbid: string;
    kdkel: string;
    kdsubkel: string;
    kdsubsubkel: string;
    nmsubsubkel: string;
};

type Summary = {
    total_bidang: number;
    total_kelompok: number;
    total_subkelompok: number;
    total_subsubkelompok: number;
};

type KodefikasiRow = {
    bidang_kode: string;
    bidang_nama: string;
    kelompok_kode: string;
    kelompok_nama: string;
    subkelompok_kode: string;
    subkelompok_nama: string;
    subsubkelompok_kode: string;
    subsubkelompok_nama: string;
};

type SearchableOption = {
    value: string;
    label: string;
    meta?: string;
};

const normalizeCodePart = (value: string): string => value.trim();

const makeKey = (...parts: string[]): string => parts.map((part) => normalizeCodePart(part)).join('.');

function SearchableDropdown({
    label,
    value,
    options,
    placeholder,
    searchPlaceholder,
    onChange,
}: {
    label: string;
    value: string;
    options: SearchableOption[];
    placeholder: string;
    searchPlaceholder: string;
    onChange: (value: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) {
            setQuery('');
        }
    }, [open]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const selectedOption = options.find((option) => option.value === value);
    const filteredOptions = options.filter((option) => {
        const normalizedQuery = query.toLowerCase();

        return (
            option.label.toLowerCase().includes(normalizedQuery) ||
            option.value.toLowerCase().includes(normalizedQuery) ||
            option.meta?.toLowerCase().includes(normalizedQuery)
        );
    });

    return (
        <div ref={containerRef} className="relative space-y-2">
            <label className="block text-sm font-semibold text-gray-900 dark:text-zinc-100">{label}</label>
            <button
                type="button"
                className="glass flex h-11 w-full items-center justify-between rounded-xl border border-white/30 px-4 text-left text-sm font-medium text-gray-900 backdrop-blur-xl transition hover:border-blue-400/40 dark:border-white/10 dark:text-zinc-100"
                onClick={() => setOpen((current) => !current)}
            >
                <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div className="glass-card bubble-shadow absolute z-30 mt-2 w-full rounded-2xl border border-white/20 bg-white/88 p-3 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-950/92">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-zinc-400" />
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={searchPlaceholder}
                            className="glass h-10 border border-white/30 pl-10 dark:border-white/10"
                        />
                    </div>

                    <div className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
                        <button
                            type="button"
                            className="flex w-full items-center rounded-xl px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-white/70 dark:text-zinc-200 dark:hover:bg-white/10"
                            onClick={() => {
                                onChange('');
                                setOpen(false);
                            }}
                        >
                            Semua
                        </button>

                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className={`flex w-full items-start rounded-xl px-3 py-2 text-left text-sm transition ${
                                        option.value === value
                                            ? 'bg-white/75 text-gray-900 dark:bg-white/12 dark:text-white'
                                            : 'text-gray-700 hover:bg-white/70 dark:text-zinc-200 dark:hover:bg-white/10'
                                    }`}
                                    onClick={() => {
                                        onChange(option.value);
                                        setOpen(false);
                                    }}
                                >
                                    <span className="min-w-0">
                                        <span className="block font-medium">{option.label}</span>
                                        {option.meta && <span className="block text-xs text-gray-500 dark:text-zinc-400">{option.meta}</span>}
                                    </span>
                                </button>
                            ))
                        ) : (
                            <div className="rounded-xl px-3 py-4 text-sm text-gray-500 dark:text-zinc-400">Tidak ada data yang cocok.</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function MasterKodefikasiBarang({
    bidang,
    kelompok,
    subkelompok,
    subsubkelompok,
    summary,
}: {
    bidang: Bidang[];
    kelompok: Kelompok[];
    subkelompok: SubKelompok[];
    subsubkelompok: SubSubKelompok[];
    summary: Summary;
}) {
    const breadcrumbs = [
        { title: 'Persediaan', href: '/stok-barang' },
        { title: 'Master Kodefikasi Barang', href: '/persediaan/master-kodefikasi' },
    ];

    const summaryCards = [
        {
            label: 'Bidang',
            value: summary.total_bidang,
            icon: LibraryBig,
            className: 'border-blue-300/30 text-blue-700 dark:border-blue-500/20 dark:text-blue-300',
        },
        {
            label: 'Kelompok',
            value: summary.total_kelompok,
            icon: BookType,
            className: 'border-emerald-300/30 text-emerald-700 dark:border-emerald-500/20 dark:text-emerald-300',
        },
        {
            label: 'Subkelompok',
            value: summary.total_subkelompok,
            icon: Layers3,
            className: 'border-amber-300/30 text-amber-700 dark:border-amber-500/20 dark:text-amber-300',
        },
        {
            label: 'Sub-subkelompok',
            value: summary.total_subsubkelompok,
            icon: Boxes,
            className: 'border-violet-300/30 text-violet-700 dark:border-violet-500/20 dark:text-violet-300',
        },
    ];

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedBidang, setSelectedBidang] = useState('');
    const [selectedKelompok, setSelectedKelompok] = useState('');
    const [selectedSubkelompok, setSelectedSubkelompok] = useState('');
    const [selectedSubsubkelompok, setSelectedSubsubkelompok] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

    const rowsPerPage = 25;

    const bidangMap = useMemo(() => new Map(bidang.map((item) => [item.kdbid, item.nmbid])), [bidang]);

    const kelompokMap = useMemo(() => new Map(kelompok.map((item) => [makeKey(item.kdbid, item.kdkel), item.nmkel])), [kelompok]);

    const subkelompokMap = useMemo(
        () => new Map(subkelompok.map((item) => [makeKey(item.kdbid, item.kdkel, item.kdsubkel), item.nmsubkel])),
        [subkelompok],
    );

    const mergedRows = useMemo<KodefikasiRow[]>(() => {
        const uniqueRows = new Map<string, KodefikasiRow>();

        for (const item of subsubkelompok) {
            const bidangKode = normalizeCodePart(item.kdbid);
            const kelompokKode = normalizeCodePart(item.kdkel);
            const subkelompokKode = normalizeCodePart(item.kdsubkel);
            const subsubkelompokKode = normalizeCodePart(item.kdsubsubkel);
            const rowKey = makeKey(bidangKode, kelompokKode, subkelompokKode, subsubkelompokKode);

            if (!uniqueRows.has(rowKey)) {
                uniqueRows.set(rowKey, {
                    bidang_kode: bidangKode,
                    bidang_nama: bidangMap.get(item.kdbid) ?? '-',
                    kelompok_kode: kelompokKode,
                    kelompok_nama: kelompokMap.get(makeKey(item.kdbid, item.kdkel)) ?? '-',
                    subkelompok_kode: subkelompokKode,
                    subkelompok_nama: subkelompokMap.get(makeKey(item.kdbid, item.kdkel, item.kdsubkel)) ?? '-',
                    subsubkelompok_kode: subsubkelompokKode,
                    subsubkelompok_nama: item.nmsubsubkel,
                });
            }
        }

        return Array.from(uniqueRows.values());
    }, [bidangMap, kelompokMap, subkelompokMap, subsubkelompok]);

    const bidangOptions = useMemo<SearchableOption[]>(
        () => bidang.map((item) => ({ value: item.kdbid, label: `[${item.kdbid}] ${item.nmbid}` })),
        [bidang],
    );

    const kelompokOptions = useMemo<SearchableOption[]>(() => {
        return kelompok
            .filter((item) => !selectedBidang || item.kdbid === selectedBidang)
            .map((item) => ({
                value: makeKey(item.kdbid, item.kdkel),
                label: `[${item.kdkel}] ${item.nmkel}`,
            }));
    }, [kelompok, selectedBidang]);

    const subkelompokOptions = useMemo<SearchableOption[]>(() => {
        return subkelompok
            .filter((item) => {
                if (selectedBidang && item.kdbid !== selectedBidang) {
                    return false;
                }

                if (selectedKelompok) {
                    const [bidangKode, kelompokKode] = selectedKelompok.split('.');

                    return item.kdbid === bidangKode && item.kdkel === kelompokKode;
                }

                return true;
            })
            .map((item) => ({
                value: makeKey(item.kdbid, item.kdkel, item.kdsubkel),
                label: `[${item.kdsubkel}] ${item.nmsubkel}`,
            }));
    }, [selectedBidang, selectedKelompok, subkelompok]);

    const availableSubkelompokValues = useMemo(() => new Set(subkelompokOptions.map((option) => option.value)), [subkelompokOptions]);

    useEffect(() => {
        if (selectedSubkelompok && !availableSubkelompokValues.has(selectedSubkelompok)) {
            setSelectedSubkelompok('');
            setSelectedSubsubkelompok('');
        }
    }, [availableSubkelompokValues, selectedSubkelompok]);

    const filteredRows = useMemo(() => {
        const normalizedQuery = searchTerm.trim().toLowerCase();

        return mergedRows.filter((row) => {
            const bidangMatch = !selectedBidang || normalizeCodePart(row.bidang_kode) === normalizeCodePart(selectedBidang);
            const kelompokMatch = !selectedKelompok || makeKey(row.bidang_kode, row.kelompok_kode) === makeKey(...selectedKelompok.split('.'));
            const subkelompokMatch =
                !selectedSubkelompok ||
                makeKey(row.bidang_kode, row.kelompok_kode, row.subkelompok_kode) === makeKey(...selectedSubkelompok.split('.'));
            const subsubkelompokMatch =
                !selectedSubsubkelompok ||
                makeKey(row.bidang_kode, row.kelompok_kode, row.subkelompok_kode, row.subsubkelompok_kode) ===
                    makeKey(...selectedSubsubkelompok.split('.'));

            const searchMatch =
                normalizedQuery.length === 0 ||
                [
                    row.bidang_kode,
                    row.bidang_nama,
                    row.kelompok_kode,
                    row.kelompok_nama,
                    row.subkelompok_kode,
                    row.subkelompok_nama,
                    row.subsubkelompok_kode,
                    row.subsubkelompok_nama,
                ].some((value) => value.toLowerCase().includes(normalizedQuery));

            return bidangMatch && kelompokMatch && subkelompokMatch && subsubkelompokMatch && searchMatch;
        });
    }, [mergedRows, searchTerm, selectedBidang, selectedKelompok, selectedSubkelompok, selectedSubsubkelompok]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedBidang, selectedKelompok, selectedSubkelompok, selectedSubsubkelompok]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
    const paginatedRows = useMemo(() => {
        const startIndex = (currentPage - 1) * rowsPerPage;

        return filteredRows.slice(startIndex, startIndex + rowsPerPage);
    }, [currentPage, filteredRows]);

    const currentRangeStart = filteredRows.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
    const currentRangeEnd = filteredRows.length === 0 ? 0 : Math.min(currentPage * rowsPerPage, filteredRows.length);

    const cellClassName = 'px-4 py-3 text-sm text-gray-700 dark:text-zinc-300';
    const headerCellClassName = 'px-4 py-3 text-left text-sm font-bold text-gray-900 dark:text-white';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Master Kodefikasi Barang" />

            <div className="min-h-screen space-y-6 p-4">
                <PageHeader
                    icon={FolderTree}
                    title="Master Kodefikasi Barang"
                    description="Referensi struktur kodefikasi barang dari master bidang, kelompok, subkelompok, dan sub-subkelompok."
                    actions={
                        <Button
                            variant="outline"
                            className="cursor-pointer rounded-lg border-white/30 dark:border-white/10"
                            onClick={() => router.get(route('persediaan.index'))}
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Stok
                        </Button>
                    }
                />

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((card) => {
                        const Icon = card.icon;

                        return (
                            <div key={card.label} className={`glass-card bubble-shadow rounded-2xl border p-5 backdrop-blur-xl ${card.className}`}>
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-semibold">{card.label}</p>
                                        <p className="mt-2 text-3xl font-extrabold">{card.value}</p>
                                    </div>
                                    <div className="bubble-shadow rounded-xl bg-white/70 p-3 text-current dark:bg-white/10">
                                        <Icon className="h-6 w-6" />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <PageContainer>
                    <div className="space-y-4">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Tabel Referensi Kodefikasi</h2>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Satu tabel gabungan seluruh hirarki kodefikasi agar verifikator bisa mencari data lebih cepat.
                                </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-zinc-400">
                                <span>
                                    Menampilkan {currentRangeStart}-{currentRangeEnd} dari {filteredRows.length} baris
                                </span>
                                {(searchTerm || selectedBidang || selectedKelompok || selectedSubkelompok || selectedSubsubkelompok) && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="glass h-9 rounded-xl border-white/30 px-3 dark:border-white/10"
                                        onClick={() => {
                                            setSearchTerm('');
                                            setSelectedBidang('');
                                            setSelectedKelompok('');
                                            setSelectedSubkelompok('');
                                            setSelectedSubsubkelompok('');
                                        }}
                                    >
                                        <X className="mr-2 h-4 w-4" /> Reset Filter
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
                            <div className="xl:col-span-1">
                                <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-zinc-100">Cari Kode / Nama</label>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-zinc-400" />
                                    <Input
                                        value={searchTerm}
                                        onChange={(event) => setSearchTerm(event.target.value)}
                                        placeholder="Cari semua level kodefikasi"
                                        className="glass h-11 border border-white/30 pl-10 dark:border-white/10"
                                    />
                                </div>
                            </div>

                            <SearchableDropdown
                                label="Bidang"
                                value={selectedBidang}
                                options={bidangOptions}
                                placeholder="Semua bidang"
                                searchPlaceholder="Cari kode atau nama bidang"
                                onChange={(value) => {
                                    setSelectedBidang(value);
                                    setSelectedKelompok('');
                                    setSelectedSubkelompok('');
                                    setSelectedSubsubkelompok('');
                                }}
                            />

                            <SearchableDropdown
                                label="Kelompok"
                                value={selectedKelompok}
                                options={kelompokOptions}
                                placeholder="Semua kelompok"
                                searchPlaceholder="Cari kode atau nama kelompok"
                                onChange={(value) => {
                                    setSelectedKelompok(value);
                                    setSelectedSubkelompok('');
                                    setSelectedSubsubkelompok('');
                                }}
                            />

                            <SearchableDropdown
                                label="Subkelompok"
                                value={selectedSubkelompok}
                                options={subkelompokOptions}
                                placeholder="Semua subkelompok"
                                searchPlaceholder="Cari kode atau nama subkelompok"
                                onChange={(value) => {
                                    setSelectedSubkelompok(value);
                                    setSelectedSubsubkelompok('');
                                }}
                            />
                        </div>

                        <div className="overflow-x-auto rounded-2xl">
                            <table className="min-w-full">
                                <thead>
                                    <tr className="glass-strong border-b border-white/20 dark:border-white/10">
                                        <th className={headerCellClassName}>Kodefikasi Barang</th>
                                        <th className={headerCellClassName}>Bidang</th>
                                        <th className={headerCellClassName}>Kelompok</th>
                                        <th className={headerCellClassName}>Subkelompok</th>
                                        <th className={headerCellClassName}>Nama Sub-subkelompok</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedRows.length > 0 ? (
                                        paginatedRows.map((item) => (
                                            <tr
                                                key={`${item.bidang_kode}-${item.kelompok_kode}-${item.subkelompok_kode}-${item.subsubkelompok_kode}`}
                                                className="border-b border-white/10 last:border-b-0 dark:border-white/5"
                                            >
                                                <td className={`${cellClassName} font-mono text-xs text-gray-500 dark:text-zinc-400`}>
                                                    {`1.${item.bidang_kode}.${item.kelompok_kode}.${item.subkelompok_kode}.${item.subsubkelompok_kode}`}
                                                </td>
                                                <td className={cellClassName}>
                                                    [{item.bidang_kode}] {item.bidang_nama}{' '}
                                                </td>
                                                <td className={cellClassName}>
                                                    [{item.kelompok_kode}] {item.kelompok_nama}
                                                </td>
                                                <td className={cellClassName}>
                                                    [{item.subkelompok_kode}] {item.subkelompok_nama}
                                                </td>
                                                <td className={cellClassName}>
                                                    [{item.subsubkelompok_kode}] {item.subsubkelompok_nama}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">
                                                Tidak ada data yang cocok dengan filter yang dipilih.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {filteredRows.length > 0 && (
                            <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/5">
                                <p className="text-sm text-gray-600 dark:text-zinc-400">
                                    Halaman {currentPage} dari {totalPages}
                                </p>

                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="glass h-10 rounded-xl border-white/30 px-4 dark:border-white/10"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                    >
                                        Sebelumnya
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="glass h-10 rounded-xl border-white/30 px-4 dark:border-white/10"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                                    >
                                        Berikutnya
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </PageContainer>
            </div>
        </AppLayout>
    );
}
