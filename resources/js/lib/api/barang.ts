// libs/api/barang.ts
export async function fetchSuggestion(params: { nama_barang?: string; merk?: string }) {
    const searchParams = new URLSearchParams();
    if (params.nama_barang) searchParams.append('nama_barang', params.nama_barang);
    if (params.merk) searchParams.append('merk', params.merk);

    try {
        const res = await fetch(`/barang/suggestion?${searchParams.toString()}`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                Accept: 'application/json',
            },
        });
        if (!res.ok) throw new Error('Gagal memuat saran barang');
        const data = await res.json();
        return data as Array<{ nama_barang: string; merk: string; satuan: string }>;
    } catch (err) {
        console.error('[fetchSuggestion]', err);
        return [];
    }
}
