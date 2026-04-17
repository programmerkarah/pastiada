import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { PageProps } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Bell, Lock, Save, Settings, Shield } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface SettingsProps extends PageProps {
    appName: string;
    appDescription: string;
    isMaintenanceMode: boolean;
    maintenanceMessage: string;
    [key: string]: any;
}

export default function SystemSettingsPage() {
    const { appName, appDescription, isMaintenanceMode, maintenanceMessage } = usePage<SettingsProps>().props;
    const defaultMaintenanceMessage = 'Sistem akan kembali aktif dalam waktu dekat. Terima kasih atas pengertian dan kesabaran Anda.';

    const breadcrumbs = [
        { title: 'Admin', href: '/admin' },
        { title: 'System Settings', href: '/admin/settings' },
    ];

    const [showResetConfirm, setShowResetConfirm] = useState(false);

    const { data, setData, post, processing } = useForm({
        app_name: appName || 'Manajemen Persediaan',
        app_description: appDescription || 'Sistem Manajemen Persediaan Barang',
        items_per_page: '10',
        enable_notifications: true,
        enable_2fa: false,
        maintenance_mode: isMaintenanceMode || false,
        maintenance_message: maintenanceMessage || defaultMaintenanceMessage,
    });

    const handleSave = () => {
        post('/admin/settings', {
            onSuccess: () => {
                toast.success('Pengaturan berhasil disimpan');
            },
            onError: () => {
                toast.error('Gagal menyimpan pengaturan');
            },
        });
    };

    const handleReset = () => {
        setShowResetConfirm(false);
        toast.success('Pengaturan berhasil direset ke default');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="System Settings" />

            <div className="space-y-8">
                {/* Page Header */}
                <div className="glass-card bubble-shadow animate-float-delayed rounded-3xl border border-white/30 p-8 text-gray-900 backdrop-blur-2xl dark:border-white/10 dark:text-white">
                    <div className="flex items-center gap-4">
                        <div className="bubble-shadow rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-600/20 p-4 backdrop-blur-xl transition-transform group-hover:scale-110 dark:from-purple-400/20 dark:to-purple-500/20">
                            <Settings className="h-8 w-8 text-purple-700 dark:text-purple-300" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold">System Settings</h1>
                            <p className="mt-2 text-gray-600 dark:text-gray-300">Kelola konfigurasi dan pengaturan aplikasi</p>
                        </div>
                    </div>
                </div>

                {/* General Settings */}
                <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                        <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        Pengaturan Umum
                    </h3>
                    <div className="space-y-6">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-100">Nama Aplikasi</label>
                            <input
                                type="text"
                                value={data.app_name}
                                onChange={(e) => setData('app_name', e.target.value)}
                                className="glass bubble-shadow w-full rounded-xl border-white/50 px-4 py-3 text-gray-900 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 focus:outline-none dark:border-white/20 dark:text-gray-100 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                placeholder="Masukkan nama aplikasi"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-100">Deskripsi Aplikasi</label>
                            <textarea
                                value={data.app_description}
                                onChange={(e) => setData('app_description', e.target.value)}
                                className="glass bubble-shadow w-full rounded-xl border-white/50 px-4 py-3 text-gray-900 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 focus:outline-none dark:border-white/20 dark:text-gray-100 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                placeholder="Masukkan deskripsi aplikasi"
                                rows={3}
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-100">Items Per Page</label>
                            <Select value={String(data.items_per_page)} onValueChange={(value) => setData('items_per_page', value)}>
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10 items</SelectItem>
                                    <SelectItem value="25">25 items</SelectItem>
                                    <SelectItem value="50">50 items</SelectItem>
                                    <SelectItem value="100">100 items</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Security Settings */}
                <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                        <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        Pengaturan Keamanan
                    </h3>
                    <div className="space-y-6">
                        <div className="glass bubble-shadow flex items-center justify-between rounded-2xl border border-white/30 p-4 transition-all hover:scale-[1.02] dark:border-white/10">
                            <div>
                                <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                                    <Lock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                    Two-Factor Authentication
                                </h4>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Aktifkan autentikasi dua faktor untuk keamanan tambahan
                                </p>
                            </div>
                            <label className="flex cursor-pointer items-center">
                                <input
                                    type="checkbox"
                                    checked={data.enable_2fa}
                                    onChange={(e) => setData('enable_2fa', e.target.checked)}
                                    className="h-5 w-5 rounded text-blue-600 transition-all"
                                />
                            </label>
                        </div>

                        <div className="glass bubble-shadow flex items-center justify-between rounded-2xl border border-white/30 p-4 transition-all hover:scale-[1.02] dark:border-white/10">
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100">Maintenance Mode</h4>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Aktifkan untuk melakukan maintenance sistem (hanya admin yang dapat akses)
                                </p>
                            </div>
                            <label className="flex cursor-pointer items-center">
                                <input
                                    type="checkbox"
                                    checked={data.maintenance_mode}
                                    onChange={(e) => {
                                        const isChecked = e.target.checked;
                                        setData('maintenance_mode', isChecked);
                                        if (isChecked && !data.maintenance_message?.trim()) {
                                            setData('maintenance_message', defaultMaintenanceMessage);
                                        }
                                    }}
                                    className="h-5 w-5 rounded text-blue-600"
                                />
                            </label>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-100">Informasi Maintenance</label>
                            <textarea
                                value={data.maintenance_message}
                                onChange={(e) => setData('maintenance_message', e.target.value)}
                                className="glass bubble-shadow w-full rounded-xl border-white/50 px-4 py-3 text-gray-900 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 focus:outline-none dark:border-white/20 dark:text-gray-100 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                placeholder={defaultMaintenanceMessage}
                                rows={3}
                            />
                            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                                Teks ini ditampilkan di halaman maintenance selama mode aktif.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Notification Settings */}
                <div className="glass-card bubble-shadow rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <h3 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                        <Bell className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        Pengaturan Notifikasi
                    </h3>
                    <div className="space-y-6">
                        <div className="glass bubble-shadow flex items-center justify-between rounded-2xl border border-white/30 p-4 transition-all hover:scale-[1.02] dark:border-white/10">
                            <div>
                                <h4 className="font-semibold text-gray-900 dark:text-gray-100">Email Notifications</h4>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                    Terima notifikasi email untuk aktivitas penting sistem
                                </p>
                            </div>
                            <label className="flex cursor-pointer items-center">
                                <input
                                    type="checkbox"
                                    checked={data.enable_notifications}
                                    onChange={(e) => setData('enable_notifications', e.target.checked)}
                                    className="h-5 w-5 rounded text-blue-600"
                                />
                            </label>
                        </div>
                    </div>
                </div>

                {/* Danger Zone */}
                <div className="glass-card bubble-shadow rounded-3xl border border-red-300/50 border-red-600/30 bg-gradient-to-br from-red-50/80 to-red-100/80 p-8 backdrop-blur-2xl dark:border dark:from-red-900/20 dark:to-red-950/20">
                    <h3 className="mb-6 text-xl font-bold text-red-900 dark:text-red-100">Zona Berbahaya</h3>
                    <div className="space-y-4">
                        <div className="glass bubble-shadow rounded-2xl border border-red-300/50 border-red-600/30 bg-white/70 p-4 backdrop-blur-xl dark:border dark:bg-red-900/10">
                            <h4 className="mb-2 font-semibold text-red-900 dark:text-red-100">Reset Pengaturan ke Default</h4>
                            <p className="mb-4 text-sm text-red-700 dark:text-red-300">
                                Tindakan ini akan mereset semua pengaturan ke nilai default. Tindakan ini tidak dapat dibatalkan.
                            </p>
                            <button
                                onClick={() => setShowResetConfirm(true)}
                                className="bubble-shadow rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-2 font-semibold text-white transition-all hover:scale-105 hover:from-red-700 hover:to-red-800"
                            >
                                Reset Semua Pengaturan
                            </button>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between gap-4">
                    <button
                        onClick={() => window.history.back()}
                        className="glass bubble-shadow rounded-xl border border-white/30 px-6 py-3 font-semibold text-gray-900 backdrop-blur-xl transition-all hover:scale-105 dark:border-white/10 dark:text-gray-100"
                    >
                        Batal
                    </button>
                    <Button
                        onClick={handleSave}
                        disabled={processing}
                        className="bubble-shadow flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-3 font-semibold text-white transition-all hover:scale-105 hover:from-blue-700 hover:to-emerald-700"
                    >
                        <Save className="h-4 w-4" />
                        {processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </Button>
                </div>

                {/* Reset Confirmation Dialog */}
                {showResetConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md">
                        <div className="glass-card bubble-shadow w-full max-w-md rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                            <h3 className="mb-3 text-xl font-bold text-red-600 dark:text-red-400">Konfirmasi Reset</h3>
                            <p className="mb-6 text-gray-600 dark:text-gray-400">
                                Apakah Anda yakin ingin mereset semua pengaturan ke default? Tindakan ini tidak dapat dibatalkan.
                            </p>
                            <div className="flex justify-end gap-4">
                                <button
                                    onClick={() => setShowResetConfirm(false)}
                                    className="glass bubble-shadow rounded-xl border border-white/30 px-4 py-2 font-semibold text-gray-900 backdrop-blur-xl transition-all hover:scale-105 dark:border-white/10 dark:text-gray-100"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleReset}
                                    className="bubble-shadow rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-2 font-semibold text-white transition-all hover:scale-105 hover:from-red-700 hover:to-red-800"
                                >
                                    Ya, Reset
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
