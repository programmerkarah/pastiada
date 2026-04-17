import { Button } from '@/components/ui/button';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface ActionButtonProps {
    onClick: () => void;
    icon?: LucideIcon;
    children: ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    className?: string;
}

export function ActionButton({ 
    onClick, 
    icon: Icon, 
    children, 
    variant = 'default', 
    size = 'sm',
    disabled = false,
    className = '' 
}: ActionButtonProps) {
    const variantClasses = {
        default: 'bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-700 dark:hover:bg-blue-600',
        success: 'bg-green-600 hover:bg-green-700 text-white dark:bg-green-700 dark:hover:bg-green-600',
        warning: 'bg-orange-600 hover:bg-orange-700 text-white dark:bg-orange-700 dark:hover:bg-orange-600',
        danger: 'bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-600',
        info: 'bg-cyan-600 hover:bg-cyan-700 text-white dark:bg-cyan-700 dark:hover:bg-cyan-600',
        secondary: 'bg-gray-600 hover:bg-gray-700 text-white dark:bg-zinc-700 dark:hover:bg-zinc-600',
    };

    const sizeClasses = {
        sm: 'text-xs px-3 py-1.5 h-8',
        md: 'text-sm px-4 py-2 h-10',
        lg: 'text-base px-5 py-2.5 h-12',
    };

    return (
        <Button
            onClick={onClick}
            disabled={disabled}
            className={`${variantClasses[variant]} ${sizeClasses[size]} font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        >
            {Icon && <Icon className={`${size === 'sm' ? 'w-3.5 h-3.5' : size === 'md' ? 'w-4 h-4' : 'w-5 h-5'} mr-1.5`} />}
            {children}
        </Button>
    );
}

interface ActionGroupProps {
    children: ReactNode;
    className?: string;
}

export function ActionGroup({ children, className = '' }: ActionGroupProps) {
    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`}>
            {children}
        </div>
    );
}

interface PageHeaderProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
    return (
        <div className="bg-white dark:bg-zinc-800 rounded-xl border-2 border-gray-200 dark:border-zinc-700 shadow-lg p-4 md:p-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{subtitle}</p>
                    )}
                </div>
                {actions && (
                    <div className="flex items-center gap-2">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    text?: string;
}

export function LoadingSpinner({ size = 'md', text }: LoadingSpinnerProps) {
    const sizeClasses = {
        sm: 'w-6 h-6',
        md: 'w-10 h-10',
        lg: 'w-16 h-16',
    };

    return (
        <div className="flex flex-col items-center justify-center p-8">
            <div className={`${sizeClasses[size]} border-4 border-blue-200 dark:border-blue-800 border-t-blue-600 dark:border-t-blue-400 rounded-full animate-spin`} />
            {text && (
                <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">{text}</p>
            )}
        </div>
    );
}

interface CardProps {
    children: ReactNode;
    className?: string;
    title?: string;
    actions?: ReactNode;
}

export function Card({ children, className = '', title, actions }: CardProps) {
    return (
        <div className={`bg-white dark:bg-zinc-800 rounded-xl border-2 border-gray-200 dark:border-zinc-700 shadow-lg overflow-hidden ${className}`}>
            {(title || actions) && (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-zinc-700 dark:to-zinc-800 px-4 md:px-6 py-4 border-b border-gray-200 dark:border-zinc-700 flex items-center justify-between">
                    {title && (
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
                    )}
                    {actions && (
                        <div className="flex items-center gap-2">
                            {actions}
                        </div>
                    )}
                </div>
            )}
            <div className="p-4 md:p-6">
                {children}
            </div>
        </div>
    );
}
