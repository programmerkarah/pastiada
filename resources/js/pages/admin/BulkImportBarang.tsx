import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { router } from '@inertiajs/react';
import ExcelJS from 'exceljs';
import { CheckCircle, FileText, FileUp, FolderClosed } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

function encrypt(obj: any) {
    return btoa(JSON.stringify(obj));
}

export default function BulkImportBarang() {
    const [showDialog, setShowDialog] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [importResult, setImportResult] = useState<string>('');
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleImport = async () => {
        if (!file) return;
        setLoading(true);
        try {
            let jsonData: any[] = [];
            if (file.name.endsWith('.xlsx')) {
                const data = await file.arrayBuffer();
                const workbook = new ExcelJS.Workbook();
                await workbook.xlsx.load(data);
                const worksheet = workbook.worksheets[0];
                jsonData = [];
                worksheet.eachRow({ includeEmpty: false }, (row: ExcelJS.Row, rowNumber: number) => {
                    if (rowNumber === 1) return; // skip header
                    const obj: any = {};
                    worksheet.getRow(1).eachCell((cell: ExcelJS.Cell, colNumber: number) => {
                        obj[cell.value as string] = row.getCell(colNumber).value;
                    });
                    jsonData.push(obj);
                });
            } else {
                setImportResult('Format file tidak didukung! (hanya .xlsx)');
                toast.error('Format file tidak didukung! (hanya .xlsx)');
                setLoading(false);
                return;
            }
            // Enkripsi data sebelum dikirim
            const encrypted = encrypt({ items: jsonData });
            router.post(
                route('admin.barang.bulkImport'),
                { data: encrypted },
                {
                    onSuccess: (page) => {
                        const result = typeof page.props?.result === 'string' ? page.props.result : 'Import berhasil!';
                        setImportResult(result);
                        toast.success(result);
                        setShowDialog(false);
                    },
                    onError: (errors) => {
                        setImportResult(errors.error || 'Import gagal!');
                        toast.error(errors.error || 'Import gagal!');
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

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button
                    onClick={() => (window.location.href = '/admin/barang/bulk-import-template')}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-orange-600 hover:to-orange-700 hover:shadow-xl"
                >
                    <FileText className="h-5 w-5" />
                    Download Template Excel
                </Button>
                <Button
                    onClick={() => setShowDialog(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-3 font-bold text-white shadow-lg transition-all duration-200 hover:from-blue-700 hover:to-emerald-700 hover:shadow-xl"
                >
                    <FileUp className="h-5 w-5" />
                    Import Barang
                </Button>
            </div>
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-3xl border-2 border-gray-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-800">
                    <DialogHeader className="border-b border-gray-200 pb-5 dark:border-zinc-700">
                        <DialogTitle className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-2xl font-bold text-transparent">
                            <FileUp className="h-7 w-7 text-blue-600" />
                            Import Barang dari Excel
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 py-6">
                        {/* File Input Area */}
                        <div className="cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 bg-gradient-to-br from-gray-50 to-gray-100 p-8 text-center transition-all duration-300 hover:border-blue-400 hover:bg-gradient-to-br hover:from-blue-50 hover:to-emerald-50 dark:border-zinc-600 dark:from-zinc-900 dark:to-zinc-800/50 dark:hover:border-blue-500 dark:hover:from-blue-950/30 dark:hover:to-emerald-950/30">
                            <div className="flex flex-col items-center gap-4">
                                <div className="rounded-full bg-gradient-to-br from-blue-100 to-emerald-100 p-4 dark:from-blue-900/30 dark:to-emerald-900/30">
                                    <FileUp className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                                </div>
                                <Input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleFileChange}
                                    className="cursor-pointer text-sm file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-gradient-to-r file:from-blue-600 file:to-emerald-600 file:px-5 file:py-2.5 file:font-bold file:text-white file:shadow-md file:transition-all file:duration-200 hover:file:from-blue-700 hover:file:to-emerald-700 hover:file:shadow-lg"
                                />
                                <div className="space-y-1 text-center">
                                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                        <FolderClosed /> Format yang didukung:{' '}
                                        <span className="font-semibold text-blue-600 dark:text-blue-400">.xlsx, .xls, .csv</span>
                                    </p>
                                    {file && (
                                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">✓ File dipilih: {file.name}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Import Button */}
                        <Button
                            onClick={handleImport}
                            disabled={!file || loading}
                            className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-6 py-4 text-base font-bold text-white shadow-lg transition-all duration-200 hover:from-emerald-700 hover:to-emerald-800 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-lg"
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <div className="h-5 w-5 animate-spin rounded-full border-3 border-white border-t-transparent"></div>
                                    Mengimpor data...
                                </span>
                            ) : (
                                <span className="flex items-center justify-center gap-2">
                                    <CheckCircle className="h-5 w-5" />
                                    Mulai Import
                                </span>
                            )}
                        </Button>

                        {/* Result Message */}
                        {importResult && (
                            <div className="rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-green-50 p-5 shadow-sm dark:border-emerald-700 dark:from-emerald-900/20 dark:to-green-900/20">
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                                    <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">{importResult}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
