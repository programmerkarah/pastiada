import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle } from 'lucide-react';

interface RejectAllModalProps {
    isOpen: boolean;
    title: string;
    description: string;
    itemCount?: number;
    itemDitolak?: Array<{ id: number; nama_barang: string; catatan_ppk?: string }>;
    itemListTitle?: string;
    confirmLabel?: string;
    showReason?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    isLoading?: boolean;
}

export function RejectAllModal({
    isOpen,
    title,
    description,
    itemCount,
    itemDitolak,
    itemListTitle = 'Daftar Barang',
    confirmLabel = 'Ya, Tolak Semua',
    showReason = true,
    onConfirm,
    onCancel,
    isLoading = false,
}: RejectAllModalProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onCancel}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader className="space-y-3 border-b border-border/60 pb-3">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-full bg-red-100 p-2 dark:bg-red-900/30">
                            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                        </div>
                        <div>
                            <DialogTitle className="text-left text-lg">{title}</DialogTitle>
                            <DialogDescription className="mt-1 text-left leading-relaxed">{description}</DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-3 py-2">
                    {itemCount && (
                        <p className="font-semibold text-gray-700 dark:text-zinc-300">
                            {itemCount} item{itemCount !== 1 ? 's' : ''} akan ditolak
                        </p>
                    )}

                    {itemDitolak && itemDitolak.length > 0 ? (
                        <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border/70 bg-muted/30 p-3">
                            <p className="font-semibold text-gray-700 dark:text-zinc-300">{itemListTitle}</p>
                            <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-700 dark:text-zinc-300">
                                {itemDitolak.map((item) => (
                                    <li key={item.id}>
                                        <p className="font-medium">{item.nama_barang}</p>
                                        {showReason ? (
                                            <p className="text-xs text-muted-foreground">Alasan: {item.catatan_ppk?.trim() || '-'}</p>
                                        ) : null}
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ) : null}
                </div>

                <DialogFooter className="flex gap-2 sm:justify-end">
                    <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading} className="cursor-pointer border-2">
                        Batal
                    </Button>
                    <Button type="button" variant="destructive" onClick={onConfirm} disabled={isLoading} className="cursor-pointer">
                        {isLoading ? 'Memproses...' : confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
