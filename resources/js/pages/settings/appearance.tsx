import { Head } from '@inertiajs/react';
import { Palette } from 'lucide-react';

import AppearanceTabs from '@/components/appearance-tabs';
import HeadingSmall from '@/components/heading-small';
import { type BreadcrumbItem } from '@/types';

import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Appearance settings',
        href: '/settings/appearance',
    },
];

export default function Appearance() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Appearance settings" />

            <SettingsLayout>
                <div className="glass-card bubble-shadow space-y-6 rounded-3xl border border-white/30 p-8 backdrop-blur-2xl dark:border-white/10">
                    <div className="flex items-center gap-3 border-b border-white/20 pb-4 dark:border-white/10">
                        <Palette className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                        <HeadingSmall title="Appearance Settings" description="Update your account's appearance and theme preferences" />
                    </div>
                    <div className="flex justify-center py-4">
                        <AppearanceTabs />
                    </div>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
