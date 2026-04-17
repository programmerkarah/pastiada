import { type BreadcrumbItem, type SharedData } from '@/types';
import { Transition } from '@headlessui/react';
import { Form, Head, Link, usePage } from '@inertiajs/react';

import DeleteUser from '@/components/delete-user';
import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { Check, CheckCircle, Clock, User, XCircle } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Profile settings',
        href: '/settings/profile',
    },
];

export default function Profile({ mustVerifyEmail, status }: { mustVerifyEmail: boolean; status?: string }) {
    const { auth } = usePage<SharedData>().props;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile settings" />

            <SettingsLayout>
                <div className="glass-card bubble-shadow space-y-6 rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <div className="flex items-center gap-3 border-b border-white/20 pb-4 dark:border-white/10">
                        <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        <HeadingSmall title="Profile Information" description="Update your name and email address" />
                    </div>
                    <Form
                        method="patch"
                        action={route('profile.update')}
                        options={{
                            preserveScroll: true,
                        }}
                        className="space-y-6"
                    >
                        {({ processing, recentlySuccessful, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="name" className="font-semibold text-gray-900 dark:text-zinc-100">
                                        Name
                                    </Label>
                                    <Input
                                        id="name"
                                        className="glass bubble-shadow rounded-xl border-white/50 px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 dark:border-white/20 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                        defaultValue={auth.user.name}
                                        name="name"
                                        required
                                        autoComplete="name"
                                        placeholder="Full name"
                                    />
                                    <InputError className="mt-2" message={errors.name} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="email" className="font-semibold text-gray-900 dark:text-zinc-100">
                                        Email Address
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        className="glass bubble-shadow rounded-xl border-white/50 px-4 py-3 text-gray-900 placeholder-gray-500 backdrop-blur-xl transition-all focus:border-blue-400/70 focus:ring-2 focus:ring-blue-300/50 dark:border-white/20 dark:text-zinc-100 dark:placeholder-gray-400 dark:focus:border-blue-500/50 dark:focus:ring-blue-600/30"
                                        defaultValue={auth.user.email}
                                        name="email"
                                        required
                                        autoComplete="username"
                                        placeholder="Email address"
                                    />
                                    <InputError className="mt-2" message={errors.email} />

                                    <p className="mt-2 flex items-center gap-2 text-sm">
                                        <span className="font-semibold text-gray-700 dark:text-gray-300">Status:</span>
                                        {auth.user.email_verified_at ? (
                                            <>
                                                <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                                <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                                                    <Check className="h-4 w-4" />
                                                    Verified
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                                                <span className="font-semibold text-red-600 dark:text-red-400">✗ Unverified</span>
                                            </>
                                        )}
                                    </p>
                                </div>

                                {mustVerifyEmail && auth.user.email_verified_at === null && (
                                    <div className="glass bubble-shadow rounded-xl border border-l-4 border-blue-400/30 border-l-blue-600 p-4 backdrop-blur-xl dark:border-blue-600/30 dark:border-l-blue-500">
                                        <p className="mb-2 text-sm text-blue-900 dark:text-blue-200">
                                            Your email address is unverified.{' '}
                                            <Link
                                                href={route('verification.send')}
                                                method="post"
                                                as="button"
                                                className="font-semibold text-blue-600 underline hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                                            >
                                                Click here to resend the verification email.
                                            </Link>
                                        </p>

                                        {status === 'verification-link-sent' && (
                                            <div className="rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400">
                                                <Check className="mr-1 inline h-4 w-4" />A new verification link has been sent to your email address.
                                            </div>
                                        )}
                                    </div>
                                )}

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
                                                Save Changes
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
                                        <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-400">Saved</p>
                                    </Transition>
                                </div>
                            </>
                        )}
                    </Form>
                </div>

                <DeleteUser />
            </SettingsLayout>
        </AppLayout>
    );
}
