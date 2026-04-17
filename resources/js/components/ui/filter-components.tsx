import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter, Search, X } from 'lucide-react';
import { ReactNode } from 'react';

interface FilterSectionProps {
    children: ReactNode;
    title?: string;
    className?: string;
}

export function FilterSection({ children, title, className = '' }: FilterSectionProps) {
    return (
        <div className={`bg-white dark:bg-zinc-800 rounded-xl border-2 border-gray-200 dark:border-zinc-700 shadow-lg p-4 md:p-6 ${className}`}>
            {title && (
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200 dark:border-zinc-700">
                    <Filter className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
                </div>
            )}
            <div className="space-y-4">
                {children}
            </div>
        </div>
    );
}

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    onClear?: () => void;
    placeholder?: string;
    label?: string;
}

export function SearchInput({ value, onChange, onClear, placeholder = 'Cari...', label }: SearchInputProps) {
    return (
        <div className="space-y-2">
            {label && (
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {label}
                </label>
            )}
            <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                </div>
                <Input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="pl-10 pr-10 h-11 bg-gray-50 dark:bg-zinc-900 border-gray-300 dark:border-zinc-600 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {value && onClear && (
                    <button
                        onClick={onClear}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center hover:opacity-70 transition-opacity"
                    >
                        <X className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                    </button>
                )}
            </div>
        </div>
    );
}

interface FilterDropdownProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Array<{ value: string; label: string }>;
    className?: string;
}

export function FilterDropdown({ label, value, onChange, options, className = '' }: FilterDropdownProps) {
    return (
        <div className={`space-y-2 ${className}`}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                {label}
            </label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger className="h-11 bg-gray-50 dark:bg-zinc-900 border-2 border-gray-300 dark:border-zinc-600">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

interface FilterActionsProps {
    onReset?: () => void;
    onApply?: () => void;
    showApply?: boolean;
    resetLabel?: string;
    applyLabel?: string;
}

export function FilterActions({ onReset, onApply, showApply = false, resetLabel = 'Reset Filter', applyLabel = 'Terapkan' }: FilterActionsProps) {
    return (
        <div className="flex gap-2 pt-2">
            {onReset && (
                <Button
                    onClick={onReset}
                    variant="outline"
                    className="flex-1 h-10 border-2 hover:bg-gray-100 dark:hover:bg-zinc-700"
                >
                    <X className="w-4 h-4 mr-2" />
                    {resetLabel}
                </Button>
            )}
            {showApply && onApply && (
                <Button
                    onClick={onApply}
                    className="flex-1 h-10 bg-blue-600 hover:bg-blue-700 text-white"
                >
                    <Search className="w-4 h-4 mr-2" />
                    {applyLabel}
                </Button>
            )}
        </div>
    );
}
