import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ComponentProps } from 'react';

type LinkProps = ComponentProps<typeof Link>;

export default function TextLink({ className = '', children, ...props }: LinkProps) {
    return (
        <Link
            className={cn(
                'text-emerald-800 underline decoration-emerald-300 underline-offset-4 transition-colors duration-300 ease-out hover:text-sky-950 hover:decoration-sky-950 dark:text-emerald-400 dark:decoration-emerald-700 dark:hover:text-green-50 dark:hover:decoration-green-50',
                className,
            )}
            {...props}
        >
            {children}
        </Link>
    );
}
