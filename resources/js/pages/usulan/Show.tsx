import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, PageProps } from '@/types';
import { Head, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import { ArrowLeft, CheckCircle, Clock, Edit, FileText, Send, XCircle } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Usulan Pengadaan', href: '/usulan-pengadaan' },
    { title: 'Detail Usulan', href: '#' },
];

interface UsulanItem {
    id: number;
    nama_barang: string;
    qty_requested: number;
    qty_approved?: number;
    unit: string;
    spesifikasi?: string;
    status: string;
    catatan_ppk?: string;
}

interface Usulan {
    id: number;
    hash_id: string;
    judul: string;
    keterangan?: string;
    status: string;
    created_at: string;
    reviewed_at?: string;
    items: UsulanItem[];
    reviewer?: {
        name: string;
    };
}

interface ShowProps extends PageProps {
    usulan: Usulan;
    canEdit: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: any }> = {
    draft: {
        label: 'Draft',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
        icon: FileText,
    },
    diajukan: {
        label: 'Diajukan',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
        icon: Clock,
    },
    direview: {
        label: 'Direview',
        className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
        icon: Clock,
    },
    disetujui: {
        label: 'Disetujui',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
        icon: CheckCircle,
    },
    ditolak: {
        label: 'Ditolak',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
        icon: XCircle,
    },
};

const ITEM_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
    pending: {
        label: 'Menunggu Review',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    },
    approved: {
        label: 'Disetujui',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
    },
    rejected: {
        label: 'Ditolak',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
    },
    partial: {
        label: 'Disetujui Sebagian',
        className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
    },
};

export default function ShowUsulanPengadaan({ usulan, canEdit }: ShowProps) {
    const statusConfig = STATUS_CONFIG[usulan.status] || STATUS_CONFIG.draft;
    const StatusIcon = statusConfig.icon;

    const handleSubmit = () => {
        router.post(route('usulan.pengadaan.submit', usulan.hash_id));
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Detail Usulan - ${usulan.judul}`} />

            <div className="space-y-6 rounded-2xl border border-border/70 bg-card/40 p-4 md:p-6">
                <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card/80 p-4 shadow-sm md:flex-row md:items-start md:justify-between md:p-6">
                    <div className="flex items-start gap-3 md:gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.get(route('usulan.pengadaan.index'))} className="cursor-pointer">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">{usulan.judul}</h1>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                <Badge className={statusConfig.className}>
                                    <StatusIcon className="mr-1 h-3 w-3" />
                                    {statusConfig.label}
                                </Badge>
                                <span className="text-sm text-muted-foreground">Dibuat {dayjs(usulan.created_at).format('DD MMMM YYYY')}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                        {canEdit && usulan.status === 'draft' && (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() => router.get(route('usulan.pengadaan.edit', usulan.hash_id))}
                                    className="cursor-pointer"
                                >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                </Button>
                                <Button onClick={handleSubmit} className="cursor-pointer">
                                    <Send className="mr-2 h-4 w-4" />
                                    Ajukan ke PPK
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <CardTitle>Informasi Usulan</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Status</p>
                                <p className="mt-1">{statusConfig.label}</p>
                            </div>
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Tanggal Dibuat</p>
                                <p className="mt-1">{dayjs(usulan.created_at).format('DD MMMM YYYY HH:mm')}</p>
                            </div>
                            {usulan.reviewed_at && (
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Tanggal Review</p>
                                    <p className="mt-1">{dayjs(usulan.reviewed_at).format('DD MMMM YYYY HH:mm')}</p>
                                </div>
                            )}
                            {usulan.reviewer && (
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Direview Oleh</p>
                                    <p className="mt-1">{usulan.reviewer.name}</p>
                                </div>
                            )}
                        </div>
                        {usulan.keterangan && (
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Keterangan</p>
                                <p className="mt-1">{usulan.keterangan}</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="border-border/70 bg-card/70">
                    <CardHeader>
                        <CardTitle>Daftar Item yang Diusulkan</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[980px] text-sm">
                                <thead className="bg-muted/60 text-muted-foreground dark:bg-muted/40">
                                    <tr className="border-b border-border/70">
                                        <th className="px-4 py-3 text-left font-semibold">No</th>
                                        <th className="px-4 py-3 text-left font-semibold">Nama Barang</th>
                                        <th className="px-4 py-3 text-left font-semibold">Jumlah Diminta</th>
                                        {usulan.status !== 'draft' && <th className="px-4 py-3 text-left font-semibold">Jumlah Disetujui</th>}
                                        <th className="px-4 py-3 text-left font-semibold">Satuan</th>
                                        {usulan.status !== 'draft' && <th className="px-4 py-3 text-left font-semibold">Status</th>}
                                        <th className="px-4 py-3 text-left font-semibold">Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {usulan.items.map((item, index) => {
                                        const itemStatusConfig = ITEM_STATUS_CONFIG[item.status] || ITEM_STATUS_CONFIG.pending;

                                        return (
                                            <tr key={item.id} className="border-b border-border/60 align-top transition-colors hover:bg-muted/30">
                                                <td className="px-4 py-3 text-muted-foreground">{index + 1}</td>
                                                <td className="px-4 py-3 font-medium text-foreground">{item.nama_barang}</td>
                                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{item.qty_requested}</td>
                                                {usulan.status !== 'draft' && (
                                                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                                        {item.qty_approved !== undefined && item.qty_approved !== null ? item.qty_approved : '-'}
                                                    </td>
                                                )}
                                                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{item.unit}</td>
                                                {usulan.status !== 'draft' && (
                                                    <td className="px-4 py-3">
                                                        <Badge className={itemStatusConfig.className}>{itemStatusConfig.label}</Badge>
                                                    </td>
                                                )}
                                                <td className="max-w-xs px-4 py-3">
                                                    <div className="space-y-1">
                                                        {item.spesifikasi && (
                                                            <p className="text-sm whitespace-pre-wrap text-foreground/90">{item.spesifikasi}</p>
                                                        )}
                                                        {item.catatan_ppk && (
                                                            <p className="text-sm text-muted-foreground italic">Catatan PPK: {item.catatan_ppk}</p>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
