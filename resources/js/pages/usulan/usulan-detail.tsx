import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';

const breadcrumbs = [
    { title: 'Pengadaan Barang', href: '#' },
    { title: 'Rekap Usulan', href: '/usulan/rekap' },
    { title: 'Detail Usulan', href: '#' },
];

interface UsulanDetailProps {
    user?: any;
    usulan?: any;
}

export default function UsulanDetail({ user, usulan }: UsulanDetailProps) {
    const { auth } = usePage<PageProps>().props;
    const isOperator = auth?.user?.role === 'Operator';

    const handleApprove = (usulanId: number) => {
        router.post(
            route('usulan.approve', usulanId),
            {},
            {
                preserveScroll: true,
            },
        );
    };

    const handleReject = (usulanId: number) => {
        router.post(
            route('usulan.reject', usulanId),
            {},
            {
                preserveScroll: true,
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Detail Usulan - ${user?.name ?? '-'}`} />
            <div className="mx-auto mt-10 max-w-full rounded-3xl border border-border/70 bg-gradient-to-br from-green-50 via-emerald-50 to-sky-100 p-8 shadow-2xl lg:max-w-5xl dark:from-zinc-900 dark:via-zinc-900/80 dark:to-zinc-950">
                <h1 className="mb-8 flex items-center justify-center gap-2 text-center text-3xl font-extrabold tracking-tight text-emerald-800 dark:text-emerald-400">
                    <span className="inline-block h-8 w-2 rounded-full bg-emerald-600"></span>
                    Detail Usulan Barang
                    <span className="ml-2 text-sky-900 dark:text-sky-200">{user?.name ? `- ${user.name}` : ''}</span>
                </h1>
                <div className="mb-8 max-w-md space-y-5">
                    <div>
                        <label className="mb-1 block font-semibold text-sky-950 dark:text-gray-100">Nama Pengusul</label>
                        <input
                            type="text"
                            value={user?.name ?? '-'}
                            disabled
                            className="w-full rounded-lg border border-emerald-200 bg-gray-100 px-4 py-2 font-bold text-sky-950 shadow-sm dark:border-emerald-700/50 dark:bg-zinc-700/50 dark:text-gray-100"
                        />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-[900px] overflow-hidden rounded-xl border border-border/70 text-sm shadow">
                        <thead>
                            <tr className="bg-gradient-to-r from-emerald-700 via-emerald-800 to-sky-900 text-white dark:from-emerald-900 dark:via-emerald-800 dark:to-sky-900">
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Nama Barang</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Merk</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Kategori</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Satuan</th>
                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Jumlah</th>
                                {isOperator && <th className="px-4 py-3 text-center font-semibold whitespace-nowrap">Aksi</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {Array.isArray(usulan) && usulan.length > 0 ? (
                                usulan.map((u, idx) => (
                                    <tr key={idx} className="border-b border-border/70 bg-card/70 text-foreground transition hover:bg-muted/30">
                                        <td className="min-w-[150px]">
                                            <input
                                                type="text"
                                                value={u.nama_barang}
                                                disabled
                                                className="w-full rounded border border-emerald-100 bg-gray-100 px-2 py-1 font-semibold dark:border-emerald-700/50 dark:bg-zinc-700/50"
                                            />
                                        </td>
                                        <td className="min-w-[120px]">
                                            <input
                                                type="text"
                                                value={u.merk}
                                                disabled
                                                className="w-full rounded border border-emerald-100 bg-gray-100 px-2 py-1 dark:border-emerald-700/50 dark:bg-zinc-700/50"
                                            />
                                        </td>
                                        <td className="min-w-[120px]">
                                            <input
                                                type="text"
                                                value={u.kategori}
                                                disabled
                                                className="w-full rounded border border-emerald-100 bg-gray-100 px-2 py-1 dark:border-emerald-700/50 dark:bg-zinc-700/50"
                                            />
                                        </td>
                                        <td className="min-w-[100px]">
                                            <input
                                                type="text"
                                                value={u.satuan}
                                                disabled
                                                className="w-full rounded border border-emerald-100 bg-gray-100 px-2 py-1 dark:border-emerald-700/50 dark:bg-zinc-700/50"
                                            />
                                        </td>
                                        <td className="min-w-[80px]">
                                            <input
                                                type="number"
                                                value={u.jumlah}
                                                disabled
                                                className="w-full rounded border border-emerald-100 bg-gray-100 px-2 py-1 text-center font-bold dark:border-emerald-700/50 dark:bg-zinc-700/50"
                                            />
                                        </td>
                                        {isOperator && (
                                            <td className="min-w-[160px] text-center">
                                                <Button
                                                    className="mr-2 cursor-pointer rounded-lg bg-emerald-700 px-4 py-1 font-semibold text-white shadow transition hover:bg-emerald-800"
                                                    onClick={() => handleApprove(u.id)}
                                                >
                                                    Approve
                                                </Button>
                                                <Button
                                                    className="cursor-pointer rounded-lg bg-red-600 px-4 py-1 font-semibold text-white shadow transition hover:bg-red-700"
                                                    onClick={() => handleReject(u.id)}
                                                >
                                                    Reject
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={isOperator ? 6 : 5} className="py-8 text-center text-gray-400 italic dark:text-gray-500">
                                        Tidak ada detail usulan barang.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AppLayout>
    );
}
