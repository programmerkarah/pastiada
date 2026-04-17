import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { cn } from '@/lib/utils';
import { type User } from '@/types';
import { Link, router } from '@inertiajs/react';
import { BadgeCheck, Check, LogOut, Settings } from 'lucide-react';

interface UserMenuContentProps {
    user: User;
}
function switchRole(roleName: string) {
    router.post('/set-active-role', { role: roleName, permanent: true }, { preserveScroll: true, preserveState: false });
}
export function UserMenuContent({ user }: UserMenuContentProps) {
    const cleanup = useMobileNavigation();
    const roles = Array.isArray(user.roles) ? (user.roles as Array<{ id?: string | number; name: string }>) : [];
    const activeRole = (user.role as string | undefined) ?? 'Guest';
    const availableRoles = [{ id: 'guest', name: 'Guest' }, ...roles.filter((role) => role.name !== 'Guest')];

    const handleLogout = () => {
        cleanup();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="px-1 py-1.5">
                    <UserInfo user={user} showEmail={true} compact={true} />
                </div>
            </DropdownMenuLabel>

            {/* Role Switcher */}
            {roles.length > 0 && (
                <>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                        <div className="px-3 py-2">
                            <DropdownMenuLabel className="flex items-center px-0 pb-1 text-xs font-bold tracking-wide text-gray-600 uppercase dark:text-gray-400">
                                <BadgeCheck className="mr-2 h-4 w-4 text-blue-600 dark:text-blue-400" />
                                Pilih Role
                            </DropdownMenuLabel>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">Role aktif menentukan akses menu dan data yang tampil.</p>
                        </div>

                        <div className="mx-1 mb-1 max-h-64 space-y-1 overflow-y-auto rounded-xl border border-gray-200/80 bg-gray-50/60 p-1 dark:border-zinc-700/60 dark:bg-zinc-900/30">
                            {availableRoles.map((role, idx) => (
                                <DropdownMenuItem
                                    key={role.id ?? role.name ?? idx}
                                    onSelect={() => switchRole(role.name)}
                                    className={cn(
                                        'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-all',
                                        role.name === activeRole
                                            ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 font-semibold text-white shadow-sm dark:from-emerald-700 dark:to-emerald-800'
                                            : 'font-medium text-gray-700 hover:bg-white dark:text-gray-200 dark:hover:bg-zinc-800/70',
                                    )}
                                >
                                    {role.name === activeRole ? (
                                        <Check className="h-4 w-4 font-bold text-white" />
                                    ) : (
                                        <div className="h-4 w-4 rounded-full border-2 border-gray-400 dark:border-gray-500" />
                                    )}
                                    <span className="flex-1">{role.name}</span>
                                    {role.name === activeRole && (
                                        <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                                            Aktif
                                        </span>
                                    )}
                                </DropdownMenuItem>
                            ))}
                        </div>
                    </DropdownMenuGroup>
                </>
            )}

            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                <DropdownMenuItem
                    asChild
                    className="mx-1 rounded-lg px-3 py-2.5 font-medium text-gray-700 transition-all hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-zinc-800/70"
                >
                    <Link className="flex w-full items-center gap-3" href={route('profile.edit')} as="button" prefetch onClick={cleanup}>
                        <Settings className="h-4 w-4" />
                        <span className="flex-1">Settings</span>
                        <span className="text-xs text-gray-400 dark:text-gray-500">{'>'}</span>
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />
            <DropdownMenuItem
                asChild
                className="mx-1 rounded-lg px-3 py-2.5 font-medium text-red-600 transition-all hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:text-red-300"
            >
                <Link className="flex w-full items-center gap-3" method="post" href={route('logout')} as="button" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" />
                    <span className="flex-1">Log out</span>
                </Link>
            </DropdownMenuItem>
        </>
    );
}
