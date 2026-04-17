import { Input } from '@/components/ui/input';
import { forwardRef, useCallback, useState } from 'react';

interface CurrencyInputProps extends Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'> {
    value: number;
    onChange: (value: number) => void;
}

/**
 * Format number to Indonesian locale string (with dots as thousands separator)
 */
export const formatCurrencyInput = (value: number): string => {
    if (isNaN(value) || value === 0) return '';
    return new Intl.NumberFormat('id-ID').format(value);
};

/**
 * Parse formatted Indonesian currency string back to number
 */
export const parseCurrencyInput = (value: string): number => {
    // Remove all dots (thousands separator in Indonesian locale)
    const cleanValue = value.replace(/\./g, '').replace(/,/g, '');
    const parsed = parseInt(cleanValue, 10);
    return isNaN(parsed) ? 0 : parsed;
};

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(({ value, onChange, className, ...props }, ref) => {
    // State to track the display value
    const [displayValue, setDisplayValue] = useState<string>(formatCurrencyInput(value));

    const handleChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const inputValue = e.target.value;

            // Allow only numbers and dots for input
            const cleanInputForDisplay = inputValue.replace(/[^0-9]/g, '');

            if (cleanInputForDisplay === '') {
                setDisplayValue('');
                onChange(0);
                return;
            }

            // Parse the numeric value
            const numericValue = parseInt(cleanInputForDisplay, 10);
            if (!isNaN(numericValue)) {
                // Format with thousands separator
                const formatted = formatCurrencyInput(numericValue);
                setDisplayValue(formatted);
                onChange(numericValue);
            }
        },
        [onChange],
    );

    // Handle focus to select all text
    const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
        e.target.select();
    }, []);

    // Keep display value in sync when value prop changes externally
    const formattedValue = formatCurrencyInput(value);
    if (formattedValue !== displayValue && document.activeElement !== ref) {
        // Only update if not currently focused (to avoid interrupting user input)
    }

    return (
        <Input
            ref={ref}
            type="text"
            inputMode="numeric"
            value={displayValue || formatCurrencyInput(value)}
            onChange={handleChange}
            onFocus={handleFocus}
            placeholder="0"
            className={className}
            {...props}
        />
    );
});

CurrencyInput.displayName = 'CurrencyInput';
