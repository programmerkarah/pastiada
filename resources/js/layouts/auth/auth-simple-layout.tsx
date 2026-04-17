import AppLogoIcon from '@/components/app-logo-icon';
import { Link, usePage } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    const { appName } = usePage().props as { appName?: string };

    return (
        <div className="relative flex min-h-svh flex-col overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-zinc-950 dark:via-purple-950/30 dark:to-blue-950/30">
            {/* Floating Bubble Decorations - matching app-shell */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="animate-float absolute top-[20%] left-[10%] h-40 w-40 rounded-full bg-gradient-to-br from-blue-400/30 to-purple-400/30 blur-3xl dark:from-blue-400/20 dark:to-purple-400/20"></div>
                <div className="animate-float-delayed absolute top-[40%] right-[15%] h-48 w-48 rounded-full bg-gradient-to-br from-purple-400/30 to-pink-400/30 blur-3xl dark:from-purple-400/20 dark:to-pink-400/20"></div>
                <div className="animate-float absolute bottom-[20%] left-[60%] h-44 w-44 rounded-full bg-gradient-to-br from-pink-400/30 to-blue-400/30 blur-3xl dark:from-pink-400/20 dark:to-blue-400/20"></div>
            </div>

            {/* Header */}
            <header className="glass-strong relative z-10 w-full border-b border-white/20 px-6 py-6 backdrop-blur-2xl lg:px-8 dark:border-white/10">
                <div className="mx-auto">
                    <Link href={route('home')} className="group inline-flex items-center gap-3">
                        <div className="bubble-shadow flex aspect-square size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-600 shadow-xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-3">
                            <AppLogoIcon className="size-7 fill-current text-white" />
                        </div>
                        <span className="animate-gradient bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-[length:200%_auto] bg-clip-text text-xl font-bold text-transparent">
                            {appName || 'Manajemen Persediaan'}
                        </span>
                    </Link>
                </div>
            </header>

            {/* Main Content */}
            <div className="relative z-10 flex flex-1 items-center justify-center p-6 md:p-10">
                <div className="w-full max-w-md">
                    <div className="flex flex-col gap-6">
                        <div className="space-y-2 text-center">
                            <h1 className="animate-gradient bg-gradient-to-r from-blue-600 via-emerald-600 to-blue-600 bg-[length:200%_auto] bg-clip-text text-3xl font-bold text-transparent md:text-4xl">
                                {title}
                            </h1>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
                        </div>
                        <div className="glass-card bubble-shadow group relative rounded-3xl border border-white/30 p-10 backdrop-blur-2xl transition-shadow duration-300 hover:shadow-2xl dark:border-white/10">
                            <div className="absolute -top-1 -right-1 -left-1 h-1 rounded-t-3xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-80"></div>
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
