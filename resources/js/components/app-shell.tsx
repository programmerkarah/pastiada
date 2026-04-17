import { SidebarProvider } from '@/components/ui/sidebar';
import { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface AppShellProps {
    children: React.ReactNode;
    variant?: 'header' | 'sidebar';
}

export function AppShell({ children, variant = 'header' }: AppShellProps) {
    const isOpen = usePage<SharedData>().props.sidebarOpen;
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        const checkDarkMode = () => {
            setIsDark(document.documentElement.classList.contains('dark'));
        };

        checkDarkMode();

        // Listen to changes
        const observer = new MutationObserver(checkDarkMode);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

        return () => observer.disconnect();
    }, []);

    if (variant === 'header') {
        return (
            <div
                className="relative flex min-h-screen w-full flex-col bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-zinc-950 dark:via-purple-950/30 dark:to-blue-950/30"
                style={{
                    backgroundColor: isDark ? 'oklch(0.145 0 0)' : 'oklch(0.98 0.02 250)',
                    backgroundImage: isDark
                        ? 'radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(168, 85, 247, 0.15) 0%, transparent 50%)'
                        : 'radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.12) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(168, 85, 247, 0.12) 0%, transparent 50%), radial-gradient(circle at 50% 50%, rgba(236, 72, 153, 0.08) 0%, transparent 50%)',
                }}
            >
                {/* Floating Bubble Decorations */}
                <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                    <div className="animate-float absolute top-[20%] left-[10%] h-32 w-32 rounded-full bg-gradient-to-br from-blue-400/30 to-purple-400/30 blur-3xl dark:from-blue-400/20 dark:to-purple-400/20"></div>
                    <div className="animate-float-delayed absolute top-[40%] right-[15%] h-40 w-40 rounded-full bg-gradient-to-br from-purple-400/30 to-pink-400/30 blur-3xl dark:from-purple-400/20 dark:to-pink-400/20"></div>
                    <div className="animate-float absolute bottom-[20%] left-[60%] h-36 w-36 rounded-full bg-gradient-to-br from-pink-400/30 to-blue-400/30 blur-3xl dark:from-pink-400/20 dark:to-blue-400/20"></div>
                </div>
                {children}
            </div>
        );
    }

    return <SidebarProvider defaultOpen={isOpen}>{children}</SidebarProvider>;
}
