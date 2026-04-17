import { Button } from '@/components/ui/button';
import { FormSelect } from '@/components/ui/form-components';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@inertiajs/react';
import { AlertTriangle, CheckCircle, CircleAlert, Database, Download, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface Backup {
    filename: string;
    size: number;
    size_formatted: string;
    created_at: string;
}

interface DatabaseProps {
    dbConnection?: string;
    dbName?: string;
    dbHost?: string;
    dbUsername?: string;
    lastBackup?: {
        filename: string;
        size: number;
        size_formatted: string;
        created_at: string;
        created_at_formatted: string;
    } | null;
}

export default function DatabaseManagementPage({ dbConnection: _dbConnection, dbName, dbHost, dbUsername, lastBackup }: DatabaseProps) {
    const breadcrumbs = [
        { title: 'Admin', href: '/admin' },
        { title: 'Database Management', href: '/admin/database' },
    ];

    const [showBackupConfirm, setShowBackupConfirm] = useState(false);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [backups, setBackups] = useState<Backup[]>([]);
    const [selectedBackup, setSelectedBackup] = useState<string>('');

    useEffect(() => {
        loadBackups();
    }, []);

    const loadBackups = async () => {
        try {
            const response = await fetch('/admin/database/list-backups');
            const data = await response.json();
            if (data.success && data.backups) {
                setBackups(data.backups);
                if (data.backups.length > 0) {
                    setSelectedBackup(data.backups[0].filename);
                }
            }
        } catch (error) {
            console.error('Error loading backups:', error);
        }
    };

    const handleBackup = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/admin/database/backup', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    Accept: 'application/json',
                },
            });

            const data = await response.json();

            if (data.success) {
                toast.success(data.message);
                loadBackups(); // Reload backup list
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error('Terjadi kesalahan saat backup');
            console.error(error);
        } finally {
            setIsLoading(false);
            setShowBackupConfirm(false);
        }
    };

    const handleRestore = async () => {
        if (!selectedBackup) {
            toast.error('Pilih file backup terlebih dahulu');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('/admin/database/restore', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    filename: selectedBackup,
                }),
            });

            const data = await response.json();

            if (data.success) {
                toast.success(data.message);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            toast.error('Terjadi kesalahan saat restore');
            console.error(error);
        } finally {
            setIsLoading(false);
            setShowRestoreConfirm(false);
        }
    };

    const handleDownloadBackup = () => {
        window.location.href = '/admin/database/download-backup';
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Database Management" />

            <div className="space-y-8">
                {/* Page Header */}
                <div className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-800 p-8 text-white shadow-lg dark:from-indigo-900 dark:to-indigo-950">
                    <div className="flex items-center gap-4">
                        <div className="rounded-lg bg-white/20 p-4 dark:bg-white/10">
                            <Database className="h-8 w-8" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold">Database Management</h1>
                            <p className="mt-2 text-indigo-100">Kelola backup dan restore database aplikasi</p>
                        </div>
                    </div>
                </div>

                {/* Database Status */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <div className="flex items-start gap-3">
                            <CheckCircle className="mt-1 h-6 w-6 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Status Database</h3>
                                <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">Connected</p>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Koneksi database aktif dan berjalan normal</p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <div className="flex items-start gap-3">
                            <Database className="mt-1 h-6 w-6 flex-shrink-0 text-blue-600 dark:text-blue-400" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Database Info</h3>
                                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-gray-100">{dbName || 'N/A'}</p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">
                                    {dbHost && `Host: ${dbHost}`}
                                    {dbUsername && ` | User: ${dbUsername}`}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                        <div className="flex items-start gap-3">
                            <Download className="mt-1 h-6 w-6 flex-shrink-0 text-purple-600 dark:text-purple-400" />
                            <div>
                                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Last Backup</h3>
                                <p className="mt-2 text-lg font-bold text-gray-900 dark:text-gray-100">
                                    {lastBackup ? lastBackup.created_at_formatted : 'No backup yet'}
                                </p>
                                {lastBackup ? (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                        {lastBackup.size_formatted} • {lastBackup.filename}
                                    </p>
                                ) : (
                                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Belum ada backup tersimpan</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Backup Section */}
                <div className="rounded-xl border-2 border-gray-200 bg-white p-8 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                    <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                        <Download className="h-5 w-5" />
                        Backup Database
                    </h3>
                    <div className="space-y-4">
                        <p className="text-gray-600 dark:text-gray-400">
                            Buat backup lengkap dari database aplikasi untuk keperluan recovery atau migrasi data.
                        </p>
                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-900/20">
                            <p className="text-sm text-blue-700 dark:text-blue-300">
                                <CircleAlert /> Proses backup akan membuat file database yang dapat diunduh dan disimpan dengan aman.
                            </p>
                        </div>
                        <div className="flex gap-4 pt-4">
                            <Button
                                onClick={() => setShowBackupConfirm(true)}
                                disabled={isLoading}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                            >
                                <Download className="h-4 w-4" />
                                {isLoading ? 'Creating Backup...' : 'Create Backup'}
                            </Button>
                            <Button
                                onClick={handleDownloadBackup}
                                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700"
                            >
                                <Download className="h-4 w-4" />
                                Download Latest Backup
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Restore Section */}
                <div className="rounded-xl border-2 border-gray-200 bg-white p-8 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                    <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                        <Upload className="h-5 w-5" />
                        Restore Database
                    </h3>
                    <div className="space-y-4">
                        <p className="text-gray-600 dark:text-gray-400">Restore database dari file backup yang telah disimpan sebelumnya.</p>

                        {/* Dropdown Pilihan Backup */}
                        {backups.length > 0 && (
                            <FormSelect
                                label="Pilih File Backup"
                                value={selectedBackup}
                                onChange={(value) => setSelectedBackup(value)}
                                options={backups.map((backup) => ({
                                    value: backup.filename,
                                    label: `${backup.filename} - ${backup.size_formatted} - ${backup.created_at}`,
                                }))}
                                placeholder="Pilih backup untuk di-restore"
                            />
                        )}

                        {backups.length === 0 && (
                            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-zinc-700 dark:bg-zinc-900">
                                <p className="text-sm text-gray-600 dark:text-gray-400">Belum ada file backup. Buat backup terlebih dahulu.</p>
                            </div>
                        )}

                        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
                            <div className="flex gap-3">
                                <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                    <AlertTriangle className="mr-2 inline h-5 w-5 text-orange-600" />
                                    Proses restore akan mengganti seluruh data database saat ini. Pastikan Anda memiliki backup data sebelum melakukan
                                    restore.
                                </p>
                            </div>
                        </div>
                        <div className="pt-4">
                            <Button
                                onClick={() => setShowRestoreConfirm(true)}
                                disabled={isLoading || backups.length === 0}
                                className="flex items-center gap-2 rounded-lg bg-yellow-600 px-6 py-3 font-semibold text-white transition hover:bg-yellow-700 disabled:opacity-50"
                            >
                                <Upload className="h-4 w-4" />
                                {isLoading ? 'Restoring...' : 'Restore from Backup'}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Database Info */}
                <div className="rounded-xl border-2 border-gray-200 bg-white p-8 shadow-lg dark:border-zinc-700 dark:bg-zinc-800">
                    <h3 className="mb-6 text-xl font-bold text-gray-900 dark:text-gray-100">Informasi Database</h3>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div>
                            <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">Host</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{dbHost || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">Port</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">3306</p>
                        </div>
                        <div>
                            <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">Username</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">{dbUsername || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">Driver</p>
                            <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">MySQL</p>
                        </div>
                    </div>
                </div>

                {/* Backup Confirmation Dialog */}
                {showBackupConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg dark:bg-zinc-800">
                            <h3 className="mb-3 text-xl font-bold text-gray-900 dark:text-gray-100">Konfirmasi Backup</h3>
                            <p className="mb-6 text-gray-600 dark:text-gray-400">
                                Lanjutkan untuk membuat backup database? Proses ini dapat memakan waktu beberapa menit tergantung ukuran database.
                            </p>
                            <div className="flex justify-end gap-4">
                                <button
                                    onClick={() => setShowBackupConfirm(false)}
                                    className="rounded-lg border-2 border-gray-300 px-4 py-2 font-semibold text-gray-900 transition hover:bg-gray-100 dark:border-zinc-600 dark:text-gray-100 dark:hover:bg-zinc-700"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleBackup}
                                    disabled={isLoading}
                                    className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isLoading ? 'Backing up...' : 'Ya, Lanjutkan'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Restore Confirmation Dialog */}
                {showRestoreConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg dark:bg-zinc-800">
                            <h3 className="mb-3 flex items-center gap-2 text-xl font-bold text-red-600 dark:text-red-400">
                                <AlertTriangle className="h-6 w-6" />
                                Konfirmasi Restore
                            </h3>
                            <p className="mb-6 text-gray-600 dark:text-gray-400">
                                Tindakan ini akan mengganti SELURUH data database saat ini. Pastikan Anda sudah membuat backup sebelum melanjutkan.
                            </p>
                            <div className="flex justify-end gap-4">
                                <button
                                    onClick={() => setShowRestoreConfirm(false)}
                                    className="rounded-lg border-2 border-gray-300 px-4 py-2 font-semibold text-gray-900 transition hover:bg-gray-100 dark:border-zinc-600 dark:text-gray-100 dark:hover:bg-zinc-700"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleRestore}
                                    disabled={isLoading}
                                    className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                                >
                                    {isLoading ? 'Restoring...' : 'Ya, Restore'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
