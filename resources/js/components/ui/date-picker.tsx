import * as Popover from '@radix-ui/react-popover';
import dayjs from 'dayjs';
import { CalendarDays } from 'lucide-react';
import { DayPicker, DateRange } from 'react-day-picker';
import 'react-day-picker/dist/style.css';
import { Button } from './button';
import { useState } from 'react';

type Props = {
    value: string | [string, string];
    onChange: (value: string | [string, string]) => void;
    mode?: 'single' | 'range';
    label?: string;
    error?: string;
    disabled?: boolean;
    inputClassName?: string;
    labelClassName?: string;
};

export default function DatePicker({ value, onChange, mode = 'single', label, error, disabled = false, inputClassName = '', labelClassName = '' }: Props) {
    const [open, setOpen] = useState(false);
    const isRange = mode === 'range';

    const selectedSingle = !isRange && typeof value === 'string' ? (value ? new Date(value) : undefined) : undefined;
    const selectedRange =
        isRange && Array.isArray(value)
            ? {
                  from: value[0] ? new Date(value[0]) : undefined,
                  to: value[1] ? new Date(value[1]) : undefined,
              }
            : undefined;

    const defaultMonth = isRange && selectedRange?.from ? selectedRange.from : !isRange && selectedSingle ? selectedSingle : new Date();

    return (
        <div className="space-y-1">
            {label && <label className={labelClassName || 'text-sm font-semibold text-emerald-800 dark:text-emerald-400'}>{label}</label>}
            <Popover.Root open={open} onOpenChange={setOpen}>
                <Popover.Trigger asChild>
                    <div className="relative">
                        <input
                            type="text"
                            readOnly
                            disabled={disabled}
                            value={
                                isRange && selectedRange?.from && selectedRange?.to
                                    ? `${dayjs(selectedRange.from).format('DD MMM YYYY')} - ${dayjs(selectedRange.to).format('DD MMM YYYY')}`
                                    : !isRange && selectedSingle
                                      ? dayjs(selectedSingle).format('DD MMM YYYY')
                                      : ''
                            }
                            placeholder={isRange ? 'Pilih rentang tanggal' : 'Pilih tanggal'}
                            className={
                                inputClassName ||
                                'w-full rounded-lg border-2 border-gray-300 bg-white px-4 py-2 pr-10 text-base text-gray-900 shadow-sm transition-colors outline-none placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-900 dark:text-gray-100 dark:placeholder:text-gray-400 dark:focus:ring-blue-800'
                            }
                        />
                        <span className="pointer-events-none absolute top-1/2 right-3 flex -translate-y-1/2 items-center">
                            <CalendarDays className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
                        </span>
                    </div>
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content 
                        className="z-[9999] mt-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 shadow-xl" 
                        sideOffset={5}
                        align="start"
                    >
                    <style>{`
                        .datepicker-clean {
                            --rdp-accent-color: #10b981;
                            --rdp-background-color: #d1fae5;
                        }
                        
                        .dark .datepicker-clean {
                            --rdp-background-color: rgba(16, 185, 129, 0.15);
                        }
                        
                        /* Completely disable today styling */
                        .datepicker-clean .rdp-day_today {
                            font-weight: inherit !important;
                            color: inherit !important;
                            background-color: transparent !important;
                            border: none !important;
                            text-decoration: none !important;
                        }
                        
                        /* Selected dates dan range endpoints */
                        .datepicker-clean .rdp-day_selected:not(.rdp-day_range_middle),
                        .datepicker-clean .rdp-day_range_start,
                        .datepicker-clean .rdp-day_range_end {
                            background-color: #10b981 !important;
                            color: white !important;
                            font-weight: 600 !important;
                        }
                        
                        /* Range middle days */
                        .datepicker-clean .rdp-day_range_middle {
                            background-color: #d1fae5 !important;
                            color: #059669 !important;
                            font-weight: 400 !important;
                        }
                        
                        .dark .datepicker-clean .rdp-day_range_middle {
                            background-color: rgba(16, 185, 129, 0.15) !important;
                            color: #10b981 !important;
                        }
                        
                        /* Border radius untuk membuat pill shape */
                        .datepicker-clean .rdp-day_range_start:not(.rdp-day_range_end) {
                            border-radius: 50% 0 0 50% !important;
                        }
                        
                        .datepicker-clean .rdp-day_range_end:not(.rdp-day_range_start) {
                            border-radius: 0 50% 50% 0 !important;
                        }
                        
                        .datepicker-clean .rdp-day_range_middle {
                            border-radius: 0 !important;
                        }
                        
                        /* Single day selection (start === end) */
                        .datepicker-clean .rdp-day_range_start.rdp-day_range_end,
                        .datepicker-clean .rdp-day_selected {
                            border-radius: 50% !important;
                        }
                    `}</style>
                    {isRange ? (
                        <DayPicker
                            mode="range"
                            disabled={disabled}
                            selected={selectedRange as DateRange}
                            defaultMonth={defaultMonth}
                            onSelect={(range: DateRange | undefined) => {
                                if (range?.from && range?.to) {
                                    const fromDate = dayjs(range.from).format('YYYY-MM-DD');
                                    const toDate = dayjs(range.to).format('YYYY-MM-DD');
                                    onChange([fromDate, toDate]);
                                    if (fromDate !== toDate) {
                                        setOpen(false);
                                    }
                                } else if (range?.from) {
                                    onChange([dayjs(range.from).format('YYYY-MM-DD'), '']);
                                } else {
                                    onChange(['', '']);
                                }
                            }}
                            className="datepicker-clean"
                            footer={
                                <div className="mt-3 flex items-center justify-between border-t border-gray-200 dark:border-zinc-700 pt-3">
                                    <Button
                                        className="rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 px-4 py-2 text-sm font-medium transition"
                                        onClick={() => {
                                            onChange(['', '']);
                                            setOpen(false);
                                        }}
                                        type="button"
                                    >
                                        Clear
                                    </Button>
                                </div>
                            }
                        />
                    ) : (
                        <DayPicker
                            mode="single"
                            disabled={disabled}
                            selected={selectedSingle}
                            defaultMonth={defaultMonth}
                            onSelect={(date: Date | undefined) => {
                                if (date) onChange(dayjs(date).format('YYYY-MM-DD'));
                                setOpen(false);
                            }}
                            className="datepicker-clean"
                            footer={
                                <div className="mt-3 flex items-center justify-between border-t border-gray-200 dark:border-zinc-700 pt-3">
                                    <Button
                                        className="rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 px-4 py-2 text-sm font-medium transition"
                                        onClick={() => {
                                            onChange('');
                                            setOpen(false);
                                        }}
                                        type="button"
                                    >
                                        Clear
                                    </Button>
                                    <Button
                                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-sm font-medium transition"
                                        onClick={() => {
                                            onChange(dayjs().format('YYYY-MM-DD'));
                                            setOpen(false);
                                        }}
                                        type="button"
                                    >
                                        Today
                                    </Button>
                                </div>
                            }
                        />
                    )}
                </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
            {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
    );
}
