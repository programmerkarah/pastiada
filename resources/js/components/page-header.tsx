import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';
import { type ReactNode } from 'react';

interface PageHeaderProps {
    title: string;
    description?: string;
    icon?: LucideIcon;
    actions?: ReactNode;
    className?: string;
}

export function PageHeader({ title, description, icon: Icon, actions, className }: PageHeaderProps) {
    return (
        <div
            className={cn(
                'glass bubble-shadow flex flex-col gap-4 rounded-2xl border border-white/20 p-6 backdrop-blur-xl md:flex-row md:items-center md:justify-between dark:border-white/10',
                className,
            )}
        >
            <div className="flex items-start gap-4">
                {Icon && (
                    <div className="bubble-shadow flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 shadow-lg">
                        <Icon className="h-6 w-6 text-white" />
                    </div>
                )}
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 md:text-3xl dark:text-white">{title}</h1>
                    {description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{description}</p>}
                </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
    );
}
