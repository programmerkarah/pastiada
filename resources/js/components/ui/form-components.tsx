import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ReactNode, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface FormFieldProps {
    label?: string;
    error?: string;
    required?: boolean;
    helper?: string;
    children: ReactNode;
    className?: string;
}

export function FormField({ label, error, required, helper, children, className = '' }: FormFieldProps) {
    return (
        <div className={`space-y-2 ${className}`}>
            {label && (
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {label}
                    {required && <span className="text-red-500 ml-1">*</span>}
                </Label>
            )}
            {children}
            {helper && !error && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{helper}</p>
            )}
            {error && (
                <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {error}
                </p>
            )}
        </div>
    );
}

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    required?: boolean;
    helper?: string;
}

export function FormInput({ label, error, required, helper, className = '', ...props }: FormInputProps) {
    return (
        <FormField label={label} error={error} required={required} helper={helper}>
            <Input
                className={`input-enhanced ${error ? 'border-red-500 focus:ring-red-500' : ''} ${className}`}
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={error ? `${props.id}-error` : undefined}
                {...props}
            />
        </FormField>
    );
}

interface FormSelectProps {
    label?: string;
    error?: string;
    required?: boolean;
    helper?: string;
    options: Array<{ value: string | number; label: string }>;
    placeholder?: string;
    value?: string | number;
    onChange?: (value: string) => void;
    disabled?: boolean;
    name?: string;
    className?: string;
}

export function FormSelect({ label, error, required, helper, options, placeholder = 'Pilih opsi', value, onChange, disabled, name, className = '' }: FormSelectProps) {
    return (
        <FormField label={label} error={error} required={required} helper={helper}>
            <Select
                value={value?.toString()}
                onValueChange={onChange}
                disabled={disabled}
                name={name}
            >
                <SelectTrigger className={`w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-900 border-2 ${
                    error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 dark:border-zinc-600'
                } rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${className}`}>
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </FormField>
    );
}

interface FormTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    required?: boolean;
    helper?: string;
}

export function FormTextarea({ label, error, required, helper, className = '', ...props }: FormTextareaProps) {
    return (
        <FormField label={label} error={error} required={required} helper={helper}>
            <textarea
                className={`w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-900 border-2 ${
                    error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 dark:border-zinc-600'
                } rounded-lg text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none ${className}`}
                aria-invalid={error ? 'true' : 'false'}
                {...props}
            />
        </FormField>
    );
}

interface FormCheckboxProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
    helper?: string;
}

export function FormCheckbox({ label, error, helper, className = '', ...props }: FormCheckboxProps) {
    return (
        <FormField error={error} helper={helper}>
            <label className="flex items-center gap-3 cursor-pointer group">
                <input
                    type="checkbox"
                    className={`w-5 h-5 rounded border-2 border-gray-300 dark:border-zinc-600 text-blue-600 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all ${className}`}
                    {...props}
                />
                <span className="text-sm text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-gray-100">
                    {label}
                </span>
            </label>
        </FormField>
    );
}

interface FormGroupProps {
    title?: string;
    description?: string;
    children: ReactNode;
    className?: string;
}

export function FormGroup({ title, description, children, className = '' }: FormGroupProps) {
    return (
        <div className={`space-y-4 ${className}`}>
            {(title || description) && (
                <div className="space-y-1">
                    {title && (
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
                    )}
                    {description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
                    )}
                </div>
            )}
            <div className="space-y-4">
                {children}
            </div>
        </div>
    );
}

interface FormContainerProps {
    title?: string;
    description?: string;
    children: ReactNode;
    className?: string;
}

export function FormContainer({ title, description, children, className = '' }: FormContainerProps) {
    return (
        <div className={`bg-white dark:bg-zinc-800 rounded-xl border-2 border-gray-200 dark:border-zinc-700 shadow-lg overflow-hidden ${className}`}>
            {(title || description) && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 px-6 py-4 border-b border-gray-200 dark:border-zinc-700">
                    {title && (
                        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
                    )}
                    {description && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{description}</p>
                    )}
                </div>
            )}
            <div className="p-6">
                {children}
            </div>
        </div>
    );
}
