import { ReactNode } from 'react';

interface EnhancedTableProps {
    children: ReactNode;
    className?: string;
}

export function EnhancedTable({ children, className = '' }: EnhancedTableProps) {
    return (
        <div className={`overflow-x-auto rounded-xl border-2 border-gray-200 dark:border-zinc-700 shadow-lg ${className}`}>
            <table className="min-w-full divide-y divide-gray-200 dark:divide-zinc-700">
                {children}
            </table>
        </div>
    );
}

interface EnhancedTableHeaderProps {
    children: ReactNode;
}

export function EnhancedTableHeader({ children }: EnhancedTableHeaderProps) {
    return (
        <thead className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950">
            {children}
        </thead>
    );
}

interface EnhancedTableBodyProps {
    children: ReactNode;
}

export function EnhancedTableBody({ children }: EnhancedTableBodyProps) {
    return (
        <tbody className="bg-white dark:bg-zinc-800 divide-y divide-gray-100 dark:divide-zinc-700">
            {children}
        </tbody>
    );
}

interface EnhancedTableRowProps {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
}

export function EnhancedTableRow({ children, onClick, className = '' }: EnhancedTableRowProps) {
    return (
        <tr
            onClick={onClick}
            className={`hover:bg-blue-50 dark:hover:bg-zinc-700/50 transition-colors duration-150 ${onClick ? 'cursor-pointer' : ''} ${className}`}
        >
            {children}
        </tr>
    );
}

interface EnhancedTableHeadProps {
    children: ReactNode;
    className?: string;
}

export function EnhancedTableHead({ children, className = '' }: EnhancedTableHeadProps) {
    return (
        <th className={`px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider ${className}`}>
            {children}
        </th>
    );
}

interface EnhancedTableCellProps {
    children: ReactNode;
    className?: string;
}

export function EnhancedTableCell({ children, className = '' }: EnhancedTableCellProps) {
    return (
        <td className={`px-4 py-3 text-sm text-gray-900 dark:text-gray-100 ${className}`}>
            {children}
        </td>
    );
}

interface StatusBadgeProps {
    status: 'aktif' | 'draft' | 'revisi' | 'ditolak' | 'pending';
    children: ReactNode;
}

export function StatusBadge({ status, children }: StatusBadgeProps) {
    const colors = {
        aktif: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
        draft: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
        revisi: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
        ditolak: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
        pending: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    };

    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.draft}`}>
            {children}
        </span>
    );
}

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description?: string;
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 text-center">
            {icon && (
                <div className="w-24 h-24 rounded-full bg-gray-100 dark:bg-zinc-700 flex items-center justify-center mb-4">
                    {icon}
                </div>
            )}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">{title}</h3>
            {description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">{description}</p>
            )}
        </div>
    );
}
