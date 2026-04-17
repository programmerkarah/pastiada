// Components
import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthLayout from '@/layouts/auth-layout';

export default function ForgotPassword({ status }: { status?: string }) {
    return (
        <AuthLayout title="Lupa kata sandi" description="Masukkan email Anda untuk menerima tautan reset kata sandi">
            <Head title="Lupa kata sandi" />

            {status && <div className="mb-4 text-center text-sm font-medium text-emerald-800 dark:text-emerald-400">{status}</div>}

            <div className="space-y-6">
                <Form method="post" action={route('password.email')}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email" className="font-medium text-gray-700 dark:text-gray-300">
                                    Email
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder="email@example.com"
                                    className="h-11 border-gray-300 bg-gray-50 focus:border-blue-500 focus:ring-blue-500/20 dark:border-zinc-600 dark:bg-zinc-900 dark:focus:border-blue-400"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="h-11 w-full rounded-lg bg-gradient-to-r from-blue-600 to-emerald-600 font-semibold text-white shadow-lg transition-all duration-300 hover:from-blue-700 hover:to-emerald-700 hover:shadow-xl"
                                    disabled={processing}
                                >
                                    {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                    Kirim Link Reset Password
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="text-center text-sm text-gray-600 dark:text-gray-400">
                    <span>Kembali ke halaman </span>
                    <TextLink
                        href={route('login')}
                        className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                        login
                    </TextLink>
                </div>
            </div>
        </AuthLayout>
    );
}
