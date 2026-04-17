import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type BreadcrumbItem } from '@/types';
import { Transition } from '@headlessui/react';
import { Head, useForm } from '@inertiajs/react';
import { Check, Clock, Lock } from 'lucide-react';
import { FormEventHandler, useRef } from 'react';

import HeadingSmall from '@/components/heading-small';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Password settings',
        href: '/settings/password',
    },
];

export default function Password() {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const { data, setData, errors, put, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Password settings" />

            <SettingsLayout>
                <div className="glass-card bubble-shadow space-y-6 rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <div className="flex items-center gap-3 border-b border-white/20 pb-4 dark:border-white/10">
                        <Lock className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        <HeadingSmall title="Update Password" description="Ensure your account is using a long, random password to stay secure" />
                    </div>

                    <form method="POST" onSubmit={updatePassword} className="space-y-6">
                        <div className="grid gap-2">
                            <Label htmlFor="current_password" className="font-semibold text-gray-900 dark:text-zinc-100">
                                Current Password
                            </Label>
                            <Input
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                type="password"
                                className="glass bubble-shadow rounded-xl border-white/50 px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 dark:border-white/20 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                autoComplete="current-password"
                                placeholder="Current password"
                            />
                            <InputError message={errors.current_password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password" className="font-semibold text-gray-900 dark:text-zinc-100">
                                New Password
                            </Label>
                            <Input
                                id="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                type="password"
                                className="glass bubble-shadow rounded-xl border-white/50 px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 dark:border-white/20 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                autoComplete="new-password"
                                placeholder="New password"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation" className="font-semibold text-gray-900 dark:text-zinc-100">
                                Confirm Password
                            </Label>
                            <Input
                                id="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                type="password"
                                className="glass bubble-shadow rounded-xl border-white/50 px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 dark:border-white/20 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                autoComplete="new-password"
                                placeholder="Confirm password"
                            />
                            <InputError message={errors.password_confirmation} />
                        </div>

                        <div className="flex items-center gap-4 border-t border-gray-200/50 pt-6 dark:border-zinc-700/50">
                            <Button
                                className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-6 py-2.5 font-semibold text-white shadow-lg transition-all hover:from-blue-700 hover:to-emerald-700 hover:shadow-xl"
                                disabled={processing}
                            >
                                {processing ? (
                                    <span className="flex items-center gap-2">
                                        <Clock className="h-4 w-4 animate-spin" />
                                        Saving...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        <Check className="h-4 w-4" />
                                        Save Password
                                    </span>
                                )}
                            </Button>

                            <Transition
                                show={recentlySuccessful}
                                enter="transition ease-in-out"
                                enterFrom="opacity-0"
                                leave="transition ease-in-out"
                                leaveTo="opacity-0"
                            >
                                <p className="flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                    <Check className="h-4 w-4" />
                                    Saved
                                </p>
                            </Transition>
                        </div>
                    </form>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
