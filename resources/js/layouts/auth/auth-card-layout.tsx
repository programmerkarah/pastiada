import AppLogoIcon from '@/components/app-logo-icon';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from '@inertiajs/react';
import { type PropsWithChildren } from 'react';

export default function AuthCardLayout({
    children,
    title,
    description,
}: PropsWithChildren<{
    name?: string;
    title?: string;
    description?: string;
}>) {
    return (
        <div className="md:p10 flex min-h-svh flex-col items-center justify-center gap-6 bg-gradient-to-br from-white to-gray-50 p-6 dark:from-zinc-950 dark:to-zinc-900">
            <div className="flex w-full max-w-md flex-col gap-6">
                <Link href={route('home')} className="flex items-center gap-2 self-center font-medium">
                    <div className="flex h-9 w-9 items-center justify-center">
                        <AppLogoIcon className="size-9 fill-current text-sky-950 dark:text-green-50" />
                    </div>
                </Link>

                <div className="flex flex-col gap-6">
                    <Card className="rounded-xl border-2 border-gray-300 bg-white shadow-lg backdrop-blur-sm dark:border-zinc-700/50 dark:bg-zinc-800/50">
                        <CardHeader className="px-10 pt-8 pb-0 text-center">
                            <CardTitle className="text-xl text-sky-950 dark:text-gray-100">{title}</CardTitle>
                            <CardDescription className="text-sky-950/70 dark:text-gray-400">{description}</CardDescription>
                        </CardHeader>
                        <CardContent className="px-10 py-8">{children}</CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
