import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { type User } from '@/types';

export function UserInfo({ user, showEmail = false, compact = false }: { user: User; showEmail?: boolean; compact?: boolean }) {
    const getInitials = useInitials();

    return (
        <div
            className={cn(
                'flex items-center rounded-xl border backdrop-blur-sm transition-all',
                compact
                    ? 'gap-3 border-gray-200/80 bg-gray-50/70 p-3 dark:border-zinc-700/60 dark:bg-zinc-900/30'
                    : 'gap-4 border-gray-200/60 bg-gradient-to-br from-white to-gray-50/80 p-4 shadow-sm hover:shadow-md dark:border-zinc-700/50 dark:from-zinc-800/50 dark:to-zinc-900/50',
            )}
        >
            <Avatar
                className={cn(
                    'overflow-hidden rounded-full bg-white dark:bg-zinc-800',
                    compact
                        ? 'h-10 w-10 border border-blue-200/60 ring-1 ring-blue-50 dark:border-blue-500/30 dark:ring-blue-900/20'
                        : 'h-12 w-12 border-2 border-blue-200/60 shadow-sm ring-2 ring-blue-50 dark:border-blue-500/30 dark:ring-blue-900/20',
                )}
            >
                <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />
                <AvatarFallback
                    className={cn(
                        'rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 font-bold text-white dark:from-blue-600 dark:to-emerald-600',
                        compact ? 'text-sm' : 'text-base',
                    )}
                >
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col text-left">
                <span className={cn('truncate font-bold text-gray-900 dark:text-white', compact ? 'text-sm' : 'text-base')}>{user.name}</span>
                {showEmail && <span className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{user.email}</span>}
            </div>
        </div>
    );
}
