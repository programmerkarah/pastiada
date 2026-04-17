import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { CheckCircle, FileText, Package, Plus, ShoppingCart, Truck } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Pelaksanaan Pengadaan', href: '/pelaksanaan-pengadaan' },
];

interface PerencanaanPengadaanItem {
    id: number;
    nama_barang: string;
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
    is_verified: boolean;
    perencanaan_pengadaan_item?: PerencanaanPengadaanItem;
}

interface Pelaksanaan {
    id: number;
    status: string;
    mode_pemilihan?: string;
    tahap_pemilihan?: string;
    penyedia_name?: string;
    contract_number?: string;
    contract_date?: string;
    total_value: number;
    created_at: string;
    perencanaan_pengadaan?: {
        id: number;
        judul: string;
        creator?: {
            name: string;
        };
    };
    creator?: {
        name: string;
    };
    items: PelaksanaanItem[];
}

interface PaginatedPelaksanaan {
    data: Pelaksanaan[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface IndexProps extends PageProps {
    pelaksanaan: PaginatedPelaksanaan;
    canCreate: boolean;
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

const formatMetodePemilihan = (mode?: string) => {
    if (!mode) {
        return '-';
    }

    if (mode === 'kompetitif') {
        return 'Kompetitif';
    }

    if (mode === 'tunggal') {
        return 'Penunjukan';
    }

    return mode
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
};

export default function PelaksanaanIndex({ pelaksanaan, canCreate }: IndexProps) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pelaksanaan Pengadaan" />

            <div className="glass-card bubble-shadow space-y-6 rounded-2xl border border-white/30 p-4 md:p-6 dark:border-white/10">
                <PageHeader
                    icon={ShoppingCart}
                    title="Pelaksanaan Pengadaan"
                    description="Kelola pelaksanaan pengadaan barang dan jasa"
                    actions={
                        canCreate && (
                            <Button onClick={() => router.get(route('pelaksanaan.pengadaan.create'))} className="w-full cursor-pointer md:w-auto">
                                <Plus className="mr-2 h-4 w-4" />
                                Buat Pelaksanaan Baru
                            </Button>
                        )
                    }
                />

                {pelaksanaan.data.length === 0 ? (
                    <div className="glass bubble-shadow rounded-xl border border-white/20 dark:border-white/10">
                        <div className="flex flex-col items-center justify-center py-14 text-center">
                            <Package className="mb-4 h-12 w-12 text-muted-foreground" />
                            <h3 className="mb-2 text-lg font-semibold">Belum Ada Pelaksanaan</h3>
                            <p className="mb-5 max-w-xl text-muted-foreground">
                                {canCreate
                                    ? 'Anda belum membuat pelaksanaan pengadaan. Mulai dengan membuat pelaksanaan baru.'
                                    : 'Belum ada pelaksanaan pengadaan yang tersedia.'}
                            </p>
                            {canCreate && (
                                <Button onClick={() => router.get(route('pelaksanaan.pengadaan.create'))} className="cursor-pointer">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Buat Pelaksanaan Baru
                                </Button>
                            )}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="glass bubble-shadow overflow-hidden rounded-xl border border-white/20 dark:border-white/10">
                            <div className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1080px] text-sm">
                                        <thead className="glass-strong">
                                            <tr className="border-b border-white/20 dark:border-white/10">
                                                <th className="px-4 py-3 text-left font-semibold">Judul Pelaksanaan</th>
                                                <th className="px-4 py-3 text-left font-semibold">Status</th>
                                                <th className="px-4 py-3 text-left font-semibold">Tanggal</th>
                                                <th className="px-4 py-3 text-left font-semibold"># Item</th>
                                                <th className="px-4 py-3 text-left font-semibold">Metode Pemilihan</th>
                                                <th className="px-4 py-3 text-left font-semibold">Penyedia</th>
                                                <th className="px-4 py-3 text-left font-semibold">Nilai Pengadaan</th>
                                                <th className="px-4 py-3 text-left font-semibold">Progress</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pelaksanaan.data.map((item) => {
                                                const statusConfig = STATUS_CONFIG[item.status] || STATUS_CONFIG.perencanaan;
                                                const StatusIcon = statusConfig.icon;
                                                const itemsVerified = item.items.filter((i) => i.is_verified).length;
                                                const totalItems = item.items.length;

                                                // Calculate progress based on status
                                                let progressText = '-';
                                                let progressPercent = 0;

                                                if (item.status === 'perencanaan') {
                                                    progressText = 'Belum dimulai';
                                                    progressPercent = 0;
                                                } else if (item.status === 'pemilihan_penyedia') {
                                                    const tahapOrder =
                                                        item.mode_pemilihan === 'kompetitif'
                                                            ? [
                                                                  'input_penyedia',
                                                                  'input_penawaran',
                                                                  'evaluasi',
                                                                  'negosiasi_harga',
                                                                  'penetapan',
                                                                  'selesai',
                                                              ]
                                                            : ['input_penyedia', 'input_harga', 'selesai'];
                                                    const currentIndex = tahapOrder.indexOf(item.tahap_pemilihan ?? '');
                                                    const totalSteps = tahapOrder.length - 1; // exclude 'selesai'
                                                    progressPercent = currentIndex >= 0 ? Math.round((currentIndex / totalSteps) * 100) : 0;
                                                    progressText = `${progressPercent}%`;
                                                } else if (item.status === 'serah_terima') {
                                                    progressPercent = totalItems > 0 ? Math.round((itemsVerified / totalItems) * 100) : 0;
                                                    progressText = `${itemsVerified}/${totalItems} (${progressPercent}%)`;
                                                } else if (item.status === 'completed') {
                                                    progressText = 'Selesai';
                                                    progressPercent = 100;
                                                }

                                                return (
                                                    <tr
                                                        key={item.id}
                                                        className="cursor-pointer border-b border-white/10 align-top transition-colors hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5"
                                                        onClick={() =>
                                                            router.get(route('pelaksanaan.pengadaan.show', btoa(JSON.stringify({ id: item.id }))))
                                                        }
                                                    >
                                                        <td className="px-4 py-3 font-semibold text-foreground">
                                                            {item.perencanaan_pengadaan?.judul || `Pelaksanaan #${item.id}`}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <Badge className={statusConfig.className}>
                                                                <StatusIcon className="mr-1 h-3 w-3" />
                                                                {statusConfig.label}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                            {dayjs(item.created_at).format('DD MMM YYYY')}
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{totalItems} item</td>
                                                        <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                            {formatMetodePemilihan(item.mode_pemilihan)}
                                                        </td>
                                                        <td className="px-4 py-3 text-muted-foreground">{item.penyedia_name || '-'}</td>
                                                        <td className="px-4 py-3 font-medium whitespace-nowrap">
                                                            {formatCurrency(item.total_value)}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex-1">
                                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                                                        <div
                                                                            className={`h-full transition-all ${
                                                                                progressPercent === 100
                                                                                    ? 'bg-green-500'
                                                                                    : progressPercent > 0
                                                                                      ? 'bg-blue-500'
                                                                                      : 'bg-gray-300 dark:bg-gray-600'
                                                                            }`}
                                                                            style={{ width: `${progressPercent}%` }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                                <span className="min-w-[100px] text-right text-xs text-muted-foreground">
                                                                    {progressText}
                                                                </span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {pelaksanaan.last_page > 1 && (
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-sm text-muted-foreground">
                                    Menampilkan {pelaksanaan.data.length} dari {pelaksanaan.total} pelaksanaan
                                </p>
                                <div className="flex gap-2">
                                    {pelaksanaan.current_page > 1 && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('pelaksanaan.pengadaan.index', { page: pelaksanaan.current_page - 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Sebelumnya
                                        </Button>
                                    )}
                                    {pelaksanaan.current_page < pelaksanaan.last_page && (
                                        <Button
                                            variant="outline"
                                            onClick={() => router.get(route('pelaksanaan.pengadaan.index', { page: pelaksanaan.current_page + 1 }))}
                                            className="cursor-pointer"
                                        >
                                            Selanjutnya
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </AppLayout>
    );
}
