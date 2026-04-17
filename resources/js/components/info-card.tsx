import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';

interface InfoCardProps {
    title: string;
    description: string;
    icon?: LucideIcon;
    variant?: 'info' | 'success' | 'warning' | 'error';
    className?: string;
}

const variantStyles = {
    info: 'border-blue-300/30 dark:border-blue-500/20',
    success: 'border-green-300/30 dark:border-green-500/20',
    warning: 'border-amber-300/30 dark:border-amber-500/20',
    error: 'border-red-300/30 dark:border-red-500/20',
};

const iconColorStyles = {
    info: 'text-blue-600 dark:text-blue-400',
    success: 'text-green-600 dark:text-green-400',
    warning: 'text-amber-600 dark:text-amber-400',
    error: 'text-red-600 dark:text-red-400',
};

export function InfoCard({ title, description, icon: Icon, variant = 'info', className }: InfoCardProps) {
    return (
        <div className={cn('glass-card bubble-shadow flex gap-4 rounded-2xl border p-6 backdrop-blur-xl', variantStyles[variant], className)}>
            {Icon && (
                <div className="shrink-0">
                    <Icon className={cn('h-6 w-6', iconColorStyles[variant])} />
                </div>
            )}
            <div>
                <h3 className={cn('text-base font-semibold', iconColorStyles[variant])}>{title}</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{description}</p>
            </div>
        </div>
    );
}
