import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { router } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import { CheckCircle, FileSpreadsheet, FileUp, FolderClosed, Grid3X3 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

function encrypt(obj: any) {
    return btoa(JSON.stringify(obj));
}

interface KodefikasiItem {
    id: number;
    nama_barang: string;
    merk: string;
    kode_bid: string;
    kode_kel: string;
    kode_subkel: string;
    kode_subsubkel: string;
    index: string;
}

export default function BulkKodefikasi() {
    const [showDialog, setShowDialog] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [importResult, setImportResult] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [previewData, setPreviewData] = useState<KodefikasiItem[]>([]);
    const [showPreview, setShowPreview] = useState(false);

    // Helper to extract code from "Kode - Nama" format (e.g., "01 - Alat Tulis" -> "01")
    const extractCode = (value: string | null | undefined): string => {
        const str = String(value || '').trim();
        if (!str) return '';
        if (str.includes(' - ')) {
            return str.split(' - ')[0].trim();
        }
        return str;
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setImportResult('');

            // Parse file for preview
            if (selectedFile.name.endsWith('.xlsx')) {
                try {
                    const data = await selectedFile.arrayBuffer();
                    const workbook = new ExcelJS.Workbook();
                    await workbook.xlsx.load(data);
                    const worksheet = workbook.worksheets[0]; // Data Kodefikasi sheet

                    const items: KodefikasiItem[] = [];
                    worksheet.eachRow({ includeEmpty: false }, (row: ExcelJS.Row, rowNumber: number) => {
                        if (rowNumber === 1) return; // skip header

                        const item: KodefikasiItem = {
                            id: Number(row.getCell(1).value) || 0,
                            nama_barang: String(row.getCell(2).value || ''),
                            merk: String(row.getCell(3).value || ''),
                            kode_bid: extractCode(row.getCell(4).value as string).padStart(2, '0'),
                            kode_kel: extractCode(row.getCell(5).value as string).padStart(2, '0'),
                            kode_subkel: extractCode(row.getCell(6).value as string).padStart(2, '0'),
                            kode_subsubkel: extractCode(row.getCell(7).value as string).padStart(3, '0'),
                            index: String(row.getCell(8).value || '').padStart(5, '0'),
                        };

                        if (item.id > 0) {
                            items.push(item);
                        }
                    });

                    setPreviewData(items.slice(0, 10)); // Preview first 10 items
                    setShowPreview(items.length > 0);
                } catch {
                    toast.error('Gagal membaca file untuk preview');
                }
            }
        }
    };

    const handleImport = async () => {
        if (!file) return;
        setLoading(true);
        try {
            const jsonData: any[] = [];
            if (file.name.endsWith('.xlsx')) {
                const data = await file.arrayBuffer();
                const workbook = new ExcelJS.Workbook();
                await workbook.xlsx.load(data);
                const worksheet = workbook.worksheets[0]; // Data Kodefikasi sheet

                worksheet.eachRow({ includeEmpty: false }, (row: ExcelJS.Row, rowNumber: number) => {
                    if (rowNumber === 1) return; // skip header

                    const item = {
                        id: Number(row.getCell(1).value) || 0,
                        kode_bid: extractCode(row.getCell(4).value as string).padStart(2, '0'),
                        kode_kel: extractCode(row.getCell(5).value as string).padStart(2, '0'),
                        kode_subkel: extractCode(row.getCell(6).value as string).padStart(2, '0'),
                        kode_subsubkel: extractCode(row.getCell(7).value as string).padStart(3, '0'),
                        index: String(row.getCell(8).value || '').padStart(5, '0'),
                    };

                    if (item.id > 0) {
                        jsonData.push(item);
                    }
                });
            } else {
                setImportResult('Format file tidak didukung! (hanya .xlsx)');
                toast.error('Format file tidak didukung! (hanya .xlsx)');
                setLoading(false);
                return;
            }

            if (jsonData.length === 0) {
                setImportResult('Tidak ada data valid dalam file!');
                toast.error('Tidak ada data valid dalam file!');
                setLoading(false);
                return;
            }

            // Enkripsi data sebelum dikirim
            const encrypted = encrypt({ items: jsonData });
            router.post(
                route('admin.kodefikasi.upload'),
                { data: encrypted },
                {
                    onSuccess: (page) => {
                        const result = typeof page.props?.result === 'string' ? page.props.result : 'Update kodefikasi berhasil!';
                        setImportResult(result);
                        toast.success(result);
                        setShowDialog(false);
                        setFile(null);
                        setPreviewData([]);
                        setShowPreview(false);
                    },
                    onError: (errors) => {
                        setImportResult(errors.error || 'Gagal update kodefikasi!');
                        toast.error(errors.error || 'Gagal update kodefikasi!');
                    },
                    onFinish: () => setLoading(false),
                },
            );
        } catch (_err) {
            setImportResult('File tidak valid atau gagal diproses!');
            toast.error('File tidak valid atau gagal diproses!');
            setLoading(false);
        }
    };

    const formatKodefikasi = (item: KodefikasiItem) => {
        if (!item.kode_bid || item.kode_bid === '00') return '-';
        return `1.${item.kode_bid}.${item.kode_kel}.${item.kode_subkel}.${item.kode_subsubkel}`;
    };

    const formatKodeBarang = (item: KodefikasiItem) => {
        if (!item.kode_bid || item.kode_bid === '00' || !item.index || item.index === '00000') return '-';
        return `1.${item.kode_bid}.${item.kode_kel}.${item.kode_subkel}.${item.kode_subsubkel}.${item.index}`;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button
                    onClick={() => (window.location.href = route('admin.kodefikasi.downloadTemplate'))}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-purple-600 hover:to-purple-700 hover:shadow-xl"
                >
                    <FileSpreadsheet className="h-5 w-5" />
                    Download Template Kodefikasi
                </Button>
                <Button
                    onClick={() => setShowDialog(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl"
                >
                    <FileUp className="h-5 w-5" />
                    Upload Kodefikasi
                </Button>
            </div>
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-3xl border-2 border-gray-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-800">
                    <DialogHeader className="border-b border-gray-200 pb-5 dark:border-zinc-700">
                        <DialogTitle className="flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-2xl font-bold text-transparent">
                            <Grid3X3 className="h-7 w-7 text-indigo-600" />
                            Update Kodefikasi Batch
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 py-6">
                        {/* File Input Area */}
                        <div className="cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 bg-gradient-to-br from-gray-50 to-gray-100 p-8 text-center transition-all duration-300 hover:border-indigo-400 hover:bg-gradient-to-br hover:from-indigo-50 hover:to-purple-50 dark:border-zinc-600 dark:from-zinc-900 dark:to-zinc-800/50 dark:hover:border-indigo-500 dark:hover:from-indigo-950/30 dark:hover:to-purple-950/30">
                            <div className="flex flex-col items-center gap-4">
                                <div className="rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 p-4 dark:from-indigo-900/30 dark:to-purple-900/30">
                                    <FileUp className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
                                </div>
                                <Input
                                    type="file"
                                    accept=".xlsx"
                                    onChange={handleFileChange}
                                    className="cursor-pointer text-sm file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-gradient-to-r file:from-indigo-600 file:to-purple-600 file:px-5 file:py-2.5 file:font-bold file:text-white file:shadow-md file:transition-all file:duration-200 hover:file:from-indigo-700 hover:file:to-purple-700 hover:file:shadow-lg"
                                />
                                <div className="space-y-1 text-center">
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        <FolderClosed className="mr-1 inline h-4 w-4" />
                                        Format yang didukung: <span className="font-semibold text-indigo-600 dark:text-indigo-400">.xlsx</span>
                                    </p>
                                    {file && (
                                        <p className="text-sm font-semibold text-purple-600 dark:text-purple-400">✓ File dipilih: {file.name}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Preview Table */}
                        {showPreview && previewData.length > 0 && (
                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-zinc-700 dark:bg-zinc-900/50">
                                <h4 className="mb-3 font-semibold text-gray-700 dark:text-gray-300">Preview Data (10 pertama):</h4>
                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-xs">
                                        <thead>
                                            <tr className="border-b border-gray-200 dark:border-zinc-700">
                                                <th className="px-2 py-2 text-left font-semibold text-gray-600 dark:text-gray-400">ID</th>
                                                <th className="px-2 py-2 text-left font-semibold text-gray-600 dark:text-gray-400">Nama Barang</th>
                                                <th className="px-2 py-2 text-left font-semibold text-gray-600 dark:text-gray-400">
                                                    Kodefikasi Baru
                                                </th>
                                                <th className="px-2 py-2 text-left font-semibold text-gray-600 dark:text-gray-400">
                                                    Index (Opsional)
                                                </th>
                                                <th className="px-2 py-2 text-left font-semibold text-gray-600 dark:text-gray-400">Kode Barang</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {previewData.map((item) => (
                                                <tr key={item.id} className="border-b border-gray-100 dark:border-zinc-800">
                                                    <td className="px-2 py-1.5 text-gray-600 dark:text-gray-400">{item.id}</td>
                                                    <td className="max-w-[200px] truncate px-2 py-1.5 text-gray-800 dark:text-gray-200">
                                                        {item.nama_barang}
                                                    </td>
                                                    <td className="px-2 py-1.5 font-mono text-indigo-600 dark:text-indigo-400">
                                                        {formatKodefikasi(item)}
                                                    </td>
                                                    <td className="px-2 py-1.5 font-mono text-emerald-600 dark:text-emerald-400">
                                                        {item.index || '-'}
                                                    </td>
                                                    <td className="px-2 py-1.5 font-mono text-purple-600 dark:text-purple-400">
                                                        {formatKodeBarang(item)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Import Button */}
                        <Button
                            onClick={handleImport}
                            disabled={!file || loading}
                            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-lg"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <div className="h-5 w-5 animate-spin rounded-full border-3 border-white border-t-transparent"></div>
                                    Memproses data...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center gap-2">
                                    <CheckCircle className="h-5 w-5" />
                                    Update Kodefikasi
                                </span>
                            )}
                        </Button>

                        {/* Result Message */}
                        {importResult && (
                            <div
                                className={`rounded-xl border-2 p-5 shadow-sm ${
                                    importResult.includes('berhasil') || importResult.includes('sukses')
                                        ? 'border-emerald-300 bg-gradient-to-r from-emerald-50 to-green-50 dark:border-emerald-700 dark:from-emerald-900/20 dark:to-green-900/20'
                                        : 'border-red-300 bg-gradient-to-r from-red-50 to-orange-50 dark:border-red-700 dark:from-red-900/20 dark:to-orange-900/20'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    {importResult.includes('berhasil') || importResult.includes('sukses') ? (
                                        <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                        <span className="text-red-600 dark:text-red-400">⚠️</span>
                                    )}
                                    <p
                                        className={`font-semibold ${
                                            importResult.includes('berhasil') || importResult.includes('sukses')
                                                ? 'text-emerald-700 dark:text-emerald-300'
                                                : 'text-red-700 dark:text-red-300'
                                        }`}
                                    >
                                        {importResult}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Info */}
                        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-900/20">
                            <h4 className="mb-2 font-semibold text-indigo-900 dark:text-indigo-100">Panduan:</h4>
                            <ul className="list-inside list-disc space-y-1 text-sm text-indigo-700 dark:text-indigo-300">
                                <li>Download template terlebih dahulu untuk mendapatkan daftar barang terkini</li>
                                <li>Gunakan dropdown pada kolom D-G untuk memilih kode BID, KEL, SUBKEL, SUBSUBKEL</li>
                                <li>Lihat sheet Master untuk referensi kode yang valid</li>
                                <li>
                                    Kolom Index (H) <strong>opsional</strong> — jika diisi, <code>Kode Barang</code> juga akan diperbarui; jika
                                    dikosongkan, hanya <code>Kodefikasi Barang</code> yang diperbarui
                                </li>
                                <li>Format Index otomatis menjadi 5 digit (contoh: 1 menjadi 00001)</li>
                                <li>Kolom K-L (Kodefikasi &amp; Kode Barang saat ini) hanya untuk referensi, jangan diubah</li>
                            </ul>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
