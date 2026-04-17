import { cn } from '@/lib/utils';
import { type ReactNode } from 'react';

interface PageContainerProps {
    children: ReactNode;
    className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
    return (
        <div
            className={cn(
                'glass-card bubble-shadow space-y-6 rounded-3xl border border-white/30 p-4 backdrop-blur-xl md:p-6 dark:border-white/10',
                className,
            )}
        >
            {children}
        </div>
    );
}
