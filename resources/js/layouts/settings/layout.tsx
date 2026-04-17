import { cn } from '@/lib/utils';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { Lock, Palette, User } from 'lucide-react';
import { type PropsWithChildren } from 'react';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: '/settings/profile',
        icon: User,
    },
    {
        title: 'Password',
        href: '/settings/password',
        icon: Lock,
    },
    {
        title: 'Appearance',
        href: '/settings/appearance',
        icon: Palette,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    // When server-side rendering, we only render the layout on the client...
    if (typeof window === 'undefined') {
        return null;
    }

    const currentPath = window.location.pathname;

    return (
        <div className="glass-card bubble-shadow space-y-6 rounded-3xl border border-white/30 px-6 py-8 backdrop-blur-2xl dark:border-white/10">
            {/* Header with Glassmorphism */}
            <div className="glass bubble-shadow rounded-2xl border border-white/30 p-6 backdrop-blur-xl dark:border-white/10">
                <div className="space-y-0.5">
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">Settings</h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Manage your profile and account settings</p>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="glass bubble-shadow flex flex-wrap gap-2 rounded-2xl border border-white/30 p-2 backdrop-blur-xl dark:border-white/10">
                {sidebarNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentPath === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            prefetch
                            className={cn(
                                'flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3 font-semibold transition-all',
                                isActive
                                    ? 'glass-strong bubble-shadow border border-blue-400/50 text-blue-700 backdrop-blur-2xl dark:border-blue-500/50 dark:text-blue-300'
                                    : 'hover:glass text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100',
                            )}
                        >
                            {Icon && <Icon className="h-5 w-5" />}
                            <span>{item.title}</span>
                        </Link>
                    );
                })}
            </div>

            {/* Content Area */}
            <div className="mx-auto w-full max-w-2xl">
                <div className="space-y-8">{children}</div>
            </div>
        </div>
    );
}
