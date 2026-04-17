import { InfoCard } from '@/components/info-card';
import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { AlertCircle, CheckCircle, Download, Grid3X3, Upload } from 'lucide-react';
import BulkImportBarang from './BulkImportBarang';
import BulkKodefikasi from './BulkKodefikasi';

export default function BulkImportPage() {
    const breadcrumbs = [
        { title: 'Admin', href: '/admin' },
        { title: 'Bulk Import Barang', href: '/admin/bulk-import' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Bulk Import Barang" />

            <div className="space-y-6">
                {/* Page Header */}
                <PageHeader title="Bulk Import Barang" description="Impor data barang persediaan secara massal dari file Excel" icon={Upload} />

                {/* Info Cards */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <InfoCard
                        variant="info"
                        icon={AlertCircle}
                        title="Format File"
                        description="Gunakan file Excel (.xlsx) dengan kolom: nama_barang, kategori, satuan, stok_barang"
                    />
                    <InfoCard
                        variant="success"
                        icon={CheckCircle}
                        title="Validasi Otomatis"
                        description="Sistem akan memvalidasi data sebelum import untuk memastikan data berkualitas"
                    />
                    <InfoCard
                        variant="info"
                        icon={Download}
                        title="Download Template"
                        description="Download template Excel untuk memudahkan proses input data barang"
                    />
                </div>

                {/* Main Import Section */}
                <PageContainer>
                    <div className="glass bubble-shadow rounded-xl border border-white/20 p-6 backdrop-blur-xl dark:border-white/10">
                        <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-gray-100">Upload File Barang</h2>
                        <BulkImportBarang />
                    </div>
                </PageContainer>

                {/* Kodefikasi Batch Section */}
                <PageContainer>
                    <div className="glass bubble-shadow rounded-xl border border-white/20 p-6 backdrop-blur-xl dark:border-white/10">
                        <div className="mb-6 flex items-center gap-3">
                            <div className="bubble-shadow flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 shadow-lg">
                                <Grid3X3 className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Atur Kodefikasi Batch</h2>
                                <p className="text-sm text-gray-600 dark:text-gray-400">Perbarui kodefikasi barang secara massal dengan file Excel</p>
                            </div>
                        </div>
                        <BulkKodefikasi />
                    </div>
                </PageContainer>

                {/* Help Section */}
                <PageContainer>
                    <div className="glass bubble-shadow rounded-xl border border-white/20 p-6 backdrop-blur-xl dark:border-white/10">
                        <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Panduan Penggunaan</h3>
                        <div className="space-y-4">
                            {[
                                {
                                    step: '1',
                                    title: 'Download Template',
                                    description: 'Klik tombol "Download Template Excel" untuk mengunduh file template yang sudah terformat',
                                },
                                {
                                    step: '2',
                                    title: 'Isi Data Barang',
                                    description: 'Buka file template dan isi data barang yang akan diimport. Pastikan semua kolom wajib terisi',
                                },
                                {
                                    step: '3',
                                    title: 'Upload File',
                                    description: 'Klik tombol "Upload File" atau drag & drop file Excel ke area yang disediakan',
                                },
                                {
                                    step: '4',
                                    title: 'Verifikasi Data',
                                    description: 'Sistem akan menampilkan preview data yang akan diimport untuk verifikasi sebelum konfirmasi',
                                },
                                {
                                    step: '5',
                                    title: 'Konfirmasi Import',
                                    description: 'Klik "Konfirmasi Import" untuk menyelesaikan proses import data barang ke sistem',
                                },
                            ].map((item, idx) => (
                                <div key={idx} className="flex gap-4">
                                    <div className="shrink-0">
                                        <div className="bubble-shadow flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-sm font-bold text-white">
                                            {item.step}
                                        </div>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-gray-900 dark:text-gray-100">{item.title}</h4>
                                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{item.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </PageContainer>

                {/* Notes */}
                <InfoCard
                    variant="warning"
                    icon={AlertCircle}
                    title="Catatan Penting"
                    description="File harus berformat Excel (.xlsx) dengan maksimum 5000 baris data. Pastikan semua kolom wajib sudah terisi sebelum upload. Duplikat data akan otomatis terdeteksi dan tidak akan diimport. Proses import dapat memakan waktu tergantung jumlah data yang diupload."
                />
            </div>
        </AppLayout>
    );
}
