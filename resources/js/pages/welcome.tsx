import AppLogoIcon from '@/components/app-logo-icon';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { LogIn, PackageOpen, ShieldCheck, TrendingUp, UserPlus, Zap } from 'lucide-react';

export default function Welcome() {
    const { auth, appName } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Welcome">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600" rel="stylesheet" />
            </Head>
            <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/50 to-emerald-50/50 dark:from-zinc-950 dark:via-blue-950/30 dark:to-emerald-950/30">
                {/* Decorative gradient orbs */}
                <div className="absolute top-0 left-0 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-400/20 blur-3xl"></div>
                <div className="absolute right-0 bottom-0 h-96 w-96 translate-x-1/2 translate-y-1/2 rounded-full bg-emerald-400/20 blur-3xl"></div>

                {/* Header / Navbar */}
                <header className="relative z-10 w-full border-b border-gray-200/50 bg-white/80 px-6 py-4 backdrop-blur-sm lg:px-8 dark:border-zinc-700/50 dark:bg-zinc-900/30">
                    <div className="mx-auto flex max-w-7xl items-center justify-between">
                        <div className="group flex items-center gap-3">
                            <div className="flex aspect-square size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-600 shadow-xl transition-all duration-300 group-hover:scale-105 group-hover:shadow-2xl">
                                <AppLogoIcon className="size-7 fill-current text-white" />
                            </div>
                            <span className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-xl font-bold text-transparent">
                                {appName || 'Manajemen Persediaan'}
                            </span>
                        </div>
                        {!auth.user && (
                            <div className="flex items-center gap-3">
                                <Link
                                    href={route('login')}
                                    className="hidden items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 transition hover:text-blue-600 sm:inline-flex dark:text-zinc-300 dark:hover:text-blue-400"
                                >
                                    <LogIn className="h-4 w-4" />
                                    Login
                                </Link>
                                <Link
                                    href={route('register')}
                                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-2.5 text-sm font-bold text-white transition-all duration-300 hover:scale-105 hover:from-blue-700 hover:to-emerald-700 hover:shadow-2xl"
                                >
                                    <UserPlus className="h-4 w-4" />
                                    Daftar Sekarang
                                </Link>
                            </div>
                        )}
                    </div>
                </header>

                {/* Hero Section */}
                <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 lg:px-8">
                    <div className="grid w-full max-w-7xl items-center gap-16 lg:grid-cols-2">
                        {/* Left Content */}
                        <div className="space-y-8 text-center lg:text-left">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/50 bg-blue-100/80 px-5 py-2.5 text-sm font-semibold text-blue-700 shadow-lg backdrop-blur-sm dark:border-blue-800/50 dark:bg-blue-900/40 dark:text-blue-300">
                                    <Zap className="h-4 w-4" />
                                    Pengelolaan Administrasi Barang Persediaan dan Distribusi Aset
                                </div>
                                <h1 className="text-5xl leading-tight font-extrabold md:text-6xl lg:text-7xl">
                                    <span className="animate-gradient bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-[length:200%_auto] bg-clip-text text-transparent">
                                        Kelola Barang Persediaan
                                    </span>
                                    <br />
                                    <span className="text-gray-900 dark:text-white">Lebih Efisien</span>
                                </h1>
                                <p className="mx-auto max-w-xl text-lg text-gray-600 lg:mx-0 dark:text-gray-300">
                                    Solusi lengkap untuk pengelolaan administrasi stok, monitoring real-time, dan sistem persediaan yang terintegrasi.
                                    Tingkatkan efisiensi operasional dan kontrol barang persediaan.
                                </p>
                            </div>

                            {/* CTA Buttons */}
                            {!auth.user && (
                                <div className="flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
                                    <Link
                                        href={route('register')}
                                        className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-emerald-600 px-10 py-5 text-lg font-bold text-white transition-all duration-300 hover:scale-105 hover:from-blue-700 hover:to-emerald-700 hover:shadow-2xl"
                                    >
                                        <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"></div>
                                        <UserPlus className="relative z-10 h-6 w-6" />
                                        <span className="relative z-10">Mulai Gratis</span>
                                    </Link>
                                    <Link
                                        href={route('login')}
                                        className="inline-flex items-center justify-center gap-3 rounded-2xl border-2 border-gray-300 bg-white px-10 py-5 text-lg font-bold text-gray-700 backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:border-blue-600 hover:text-blue-600 hover:shadow-xl dark:border-zinc-600 dark:bg-zinc-900/50 dark:text-zinc-300 dark:hover:border-blue-400 dark:hover:text-blue-400"
                                    >
                                        <LogIn className="h-6 w-6" />
                                        Login
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Right Content - Features */}
                        <div className="grid gap-6">
                            {/* Feature Card 1 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-blue-200/50 bg-white p-8 shadow-xl backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-blue-900/50 dark:bg-zinc-800/80">
                                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                                <div className="relative z-10 flex items-start gap-4">
                                    <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                                        <PackageOpen className="h-7 w-7 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">Manajemen Stok Real-time</h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Pantau stok barang secara real-time dengan sistem yang akurat dan mudah digunakan
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Feature Card 2 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-emerald-200/50 bg-white p-8 shadow-xl backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-emerald-900/50 dark:bg-zinc-800/80">
                                <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                                <div className="relative z-10 flex items-start gap-4">
                                    <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                                        <TrendingUp className="h-7 w-7 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">Laporan & Analytics</h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Dapatkan insight mendalam dengan laporan komprehensif dan visualisasi data yang interaktif
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Feature Card 3 */}
                            <div className="group relative overflow-hidden rounded-2xl border border-purple-200/50 bg-white p-8 shadow-xl backdrop-blur-sm transition-all duration-500 hover:-translate-y-2 hover:scale-[1.02] hover:shadow-2xl dark:border-purple-900/50 dark:bg-zinc-800/80">
                                <div className="absolute inset-0 bg-gradient-to-br from-purple-400/10 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                                <div className="relative z-10 flex items-start gap-4">
                                    <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                                        <ShieldCheck className="h-7 w-7 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">Aman & Terpercaya</h3>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Sistem keamanan berlapis dengan kontrol akses berbasis role untuk melindungi data Anda
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>

                {/* Footer */}
                <footer className="w-full border-t border-gray-200 bg-white backdrop-blur-sm dark:border-zinc-700 dark:bg-zinc-800/50">
                    <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
                        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                &copy; {new Date().getFullYear()} {appName || 'Manajemen Persediaan'}. All rights reserved.
                            </p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
