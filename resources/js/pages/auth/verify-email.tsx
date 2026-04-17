// Components
import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';

import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <AuthLayout
            title="Verifikasi Email"
            description="Silakan verifikasi alamat email Anda dengan mengklik tautan yang telah kami kirimkan ke email Anda."
        >
            <Head title="Email verification" />

            <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-emerald-50/30 p-6 dark:bg-zinc-900">
                <div className="w-full max-w-xl rounded-2xl border-2 border-gray-300 bg-white px-6 py-8 shadow-2xl md:max-w-2xl md:px-12 md:py-10 dark:border-zinc-700 dark:bg-zinc-800">
                    <div className="px-2 py-2 text-center md:px-8 md:py-6">
                        <h1 className="mb-2 text-2xl font-bold text-gray-900 dark:text-zinc-100">Verifikasi Email Anda</h1>
                        <p className="mb-4 text-gray-600 dark:text-zinc-300">
                            Kami telah mengirimkan email verifikasi ke alamat email yang Anda gunakan saat mendaftar.
                            <br />
                            <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                                Cek kotak masuk dan folder spam pada email Anda.
                            </span>
                        </p>
                        <div className="mb-4">
                            <span className="block text-sm text-sky-950/80 dark:text-zinc-400">Email yang digunakan:</span>
                            <span className="block text-base font-semibold text-emerald-900 dark:text-emerald-400">
                                {window.Laravel?.user?.email ?? 'Email Anda'}
                            </span>
                        </div>
                        {status && (
                            <div className="mb-4 rounded border border-emerald-400 bg-emerald-100 p-2 text-sm text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                {status === 'verification-link-sent' ? 'Email verifikasi baru telah dikirim. Silakan cek email Anda.' : status}
                            </div>
                        )}
                        <Form method="post" action={route('verification.send')} className="space-y-4">
                            {({ processing }) => (
                                <>
                                    <Button
                                        disabled={processing}
                                        variant="secondary"
                                        className="w-full rounded-lg bg-emerald-800 py-2 font-semibold text-white shadow transition hover:bg-emerald-900"
                                    >
                                        {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                        Kirim ulang email verifikasi
                                    </Button>

                                    <TextLink href={route('logout')} method="post" className="mx-auto block text-sm">
                                        Keluar Akun
                                    </TextLink>
                                </>
                            )}
                        </Form>
                        <div className="mt-6 text-xs text-sky-950/60 dark:text-zinc-400">
                            <ul className="inline-block list-inside list-disc text-left dark:text-zinc-300">
                                <li>Jika Anda tidak menerima email, klik tombol di atas untuk mengirim ulang.</li>
                                <li>Pastikan email yang digunakan benar dan aktif.</li>
                                <li>Hubungi admin jika mengalami kendala verifikasi.</li>
                            </ul>
                        </div>
                    </div>
                    <div className="rounded-b-2xl bg-gradient-to-r from-blue-600 to-emerald-600 px-2 py-4 text-center text-white md:px-8 dark:bg-zinc-950">
                        <span>Terima kasih telah mendaftar. </span>
                        <span>Pastikan email Anda terverifikasi untuk mengakses seluruh fitur aplikasi.</span>
                    </div>
                </div>
            </div>
        </AuthLayout>
    );
}
