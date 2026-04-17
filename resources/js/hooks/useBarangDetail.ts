import { useDebounce } from '@/hooks/use-debounce';
import { useEffect, useState } from 'react';

export function useBarangDetail(nama: string, merk: string) {
    const [satuan, setSatuan] = useState('');
    const debouncedNama = useDebounce(nama);
    const debouncedMerk = useDebounce(merk);

    useEffect(() => {
        if (!debouncedNama || !debouncedMerk) return;

        const fetchDetail = async () => {
            try {
                const res = await fetch(
                    route('barang.detail') + `?nama=${encodeURIComponent(debouncedNama)}` + `&merk=${encodeURIComponent(debouncedMerk)}`,
                );
                if (!res.ok) return;
                const detail = await res.json();
                setSatuan(detail.satuan || '');
            } catch (err) {
                console.error('Gagal fetch detail barang:', err);
            }
        };

        fetchDetail();
    }, [debouncedNama, debouncedMerk]);

    return satuan;
}
