import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Role, type User } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ChevronDown, Save, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

type PageProps = {
    users: string | User[];
    roles: string | Role[];
    success?: string;
    error?: string;
};

export default function Admin() {
    const { users: encodedUsers, roles: encodedRoles, success, error } = usePage<PageProps>().props;
    const hasShownToast = useRef(false);
    const [expandedUsers, setExpandedUsers] = useState<Set<number>>(new Set());
    const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set());
    const [batchRoleId, setBatchRoleId] = useState<string>('');

    // useForm must be at component top level, not inside handlers

    const {
        data: _data,
        setData: _setData,
        post: _post,
        processing: _processing,
    } = useForm({
        assignments: '',
    });

    // Decode base64 data from controller
    let userArr: User[] = [];
    let rolesArr: Role[] = [];

    try {
        if (typeof encodedUsers === 'string' && encodedUsers.length > 0) {
            const decoded = JSON.parse(atob(encodedUsers));
            userArr = Array.isArray(decoded) ? decoded : [decoded];
            console.log('Successfully decoded users:', userArr);
        } else if (Array.isArray(encodedUsers)) {
            userArr = encodedUsers;
        }

        if (typeof encodedRoles === 'string' && encodedRoles.length > 0) {
            const decoded = JSON.parse(atob(encodedRoles));
            rolesArr = Array.isArray(decoded) ? decoded : [decoded];
            console.log('Successfully decoded roles:', rolesArr);
        } else if (Array.isArray(encodedRoles)) {
            rolesArr = encodedRoles;
        }
    } catch (e) {
        console.error('Error decoding data:', e);
        console.error('Encoded users:', encodedUsers);
        console.error('Encoded roles:', encodedRoles);
    }

    useEffect(() => {
        if (!hasShownToast.current) {
            if (success && typeof success === 'string') {
                toast.success(success, { duration: 2000 });
                hasShownToast.current = false;
            }
            if (error && typeof error === 'string') {
                toast.error(error, { duration: 2000 });
                hasShownToast.current = false;
            }
        }
    }, [success, error]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Admin', href: '/admin' },
        { title: 'Assign Roles', href: '/admin/assign' },
    ];

    const toggleUserExpand = (userId: number) => {
        setExpandedUsers((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(userId)) {
                newSet.delete(userId);
            } else {
                newSet.add(userId);
            }
            return newSet;
        });
    };

    const toggleUserSelect = (userId: number) => {
        setSelectedUsers((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(userId)) {
                newSet.delete(userId);
            } else {
                newSet.add(userId);
            }
            return newSet;
        });
    };

    const toggleSelectAll = () => {
        if (selectedUsers.size === userArr.length) {
            setSelectedUsers(new Set());
        } else {
            setSelectedUsers(new Set(userArr.map((u) => u.id)));
        }
    };

    const handleBatchAssign = () => {
        if (!batchRoleId || selectedUsers.size === 0) {
            toast.error('Pilih minimal 1 user dan 1 role');
            return;
        }

        const roleId = parseInt(batchRoleId);
        const assignments = Array.from(selectedUsers).map((userId) => ({
            user_id: userId,
            roles: [roleId],
        }));

        const encodedAssignments = btoa(JSON.stringify(assignments));

        // Gunakan router.post langsung dengan data yang dikirim
        router.post(
            route('admin.assign-roles'),
            {
                assignments: encodedAssignments,
            },
            {
                onSuccess: () => {
                    setSelectedUsers(new Set());
                    setBatchRoleId('');
                    toast.success('Role berhasil di-assign');
                },
                onError: (errors: Record<string, string>) => {
                    console.error('Error assigning roles:', errors);
                    toast.error('Gagal assign role');
                },
            },
        );
    };

    const isAllSelected = selectedUsers.size === userArr.length && userArr.length > 0;

    const _isPartialSelected = selectedUsers.size > 0 && selectedUsers.size < userArr.length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Assign Roles" />
            <div className="space-y-6">
                <PageHeader title="Assign Roles to Users" description="Kelola role dan permission untuk setiap user" icon={Users} />

                <PageContainer className="space-y-6">
                    {selectedUsers.size > 0 && (
                        <div className="glass-strong bubble-shadow rounded-2xl border border-blue-300/40 p-5 backdrop-blur-2xl dark:border-blue-600/30">
                            <div className="flex flex-col items-end gap-4 md:flex-row">
                                <div className="flex-1">
                                    <label className="mb-2 block text-sm font-semibold text-gray-900 dark:text-gray-100">
                                        Assign Role ke {selectedUsers.size} user(s)
                                    </label>
                                    <Select value={batchRoleId} onValueChange={setBatchRoleId}>
                                        <SelectTrigger className="border border-white/40 bg-white/70 dark:border-white/20 dark:bg-zinc-900/50">
                                            <SelectValue placeholder="Pilih role yang akan di-assign" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {rolesArr.map((role) => (
                                                <SelectItem key={role.id} value={role.id.toString()}>
                                                    {role.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Button
                                    onClick={handleBatchAssign}
                                    disabled={!batchRoleId}
                                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md"
                                >
                                    <Save className="h-4 w-4" />
                                    Assign Role
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="overflow-hidden rounded-2xl border border-white/30 bg-white/40 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/30">
                        <div className="glass-strong border-b border-white/30 px-6 py-4 dark:border-white/10">
                            <div className="flex items-center gap-4">
                                <Checkbox checked={isAllSelected} onCheckedChange={toggleSelectAll} className="h-5 w-5" />
                                <div className="flex-1">
                                    <h2 className="font-semibold text-gray-900 dark:text-gray-100">User</h2>
                                </div>
                                <div className="hidden text-sm text-gray-600 md:block dark:text-gray-400">
                                    {selectedUsers.size > 0 && `${selectedUsers.size} dipilih`}
                                </div>
                            </div>
                        </div>

                        <div className="divide-y divide-white/20 dark:divide-white/10">
                            {userArr && userArr.length > 0 ? (
                                userArr.map((user) => (
                                    <UserRoleExpandable
                                        key={user.id}
                                        user={user}
                                        roles={rolesArr}
                                        isExpanded={expandedUsers.has(user.id)}
                                        isSelected={selectedUsers.has(user.id)}
                                        onToggleExpand={() => toggleUserExpand(user.id)}
                                        onToggleSelect={() => toggleUserSelect(user.id)}
                                    />
                                ))
                            ) : (
                                <div className="px-6 py-12 text-center">
                                    <Users className="mx-auto mb-3 h-12 w-12 text-gray-400 dark:text-gray-600" />
                                    <p className="text-gray-500 dark:text-gray-400">Tidak ada user yang ditemukan</p>
                                </div>
                            )}
                        </div>
                    </div>
                </PageContainer>
            </div>
        </AppLayout>
    );
}

function UserRoleExpandable({
    user,
    roles,
    isExpanded,
    isSelected,
    onToggleExpand,
    onToggleSelect,
}: {
    user: User;
    roles: Role[];
    isExpanded: boolean;
    isSelected: boolean;
    onToggleExpand: () => void;
    onToggleSelect: () => void;
}) {
    function encrypt(obj: any) {
        return btoa(JSON.stringify(obj));
    }

    function decrypt(str: string) {
        return JSON.parse(atob(str));
    }

    const { data, setData, post, processing } = useForm({
        assignments: encrypt([
            {
                user_id: user.id,
                roles: Array.isArray(user.roles) ? user.roles.map((role: any) => role.id) : [],
            },
        ]),
        mode: 'sync', // Sync mode untuk individual user (bisa tambah & hapus)
    });

    const toggleRole = (roleId: number) => {
        const assignmentsArr = decrypt(data.assignments);
        const currentRoles = assignmentsArr[0].roles;
        const updatedRoles = currentRoles.includes(roleId) ? currentRoles.filter((id: number) => id !== roleId) : [...currentRoles, roleId];
        assignmentsArr[0].roles = updatedRoles;
        setData('assignments', encrypt(assignmentsArr));
    };

    const handleSave = () => {
        post(route('admin.assign-roles'));
    };

    const assignmentsArr = decrypt(data.assignments);
    const currentRoles = assignmentsArr[0].roles;
    const assignedRolesCount = currentRoles.length;

    return (
        <>
            <div className="px-6 py-4 transition-colors hover:bg-white/30 dark:hover:bg-white/5">
                <div className="flex items-center gap-4">
                    <Checkbox checked={isSelected} onCheckedChange={onToggleSelect} className="h-5 w-5" />

                    <button onClick={onToggleExpand} className="flex-1 text-left transition-opacity hover:opacity-80">
                        <div className="flex items-center gap-3">
                            <div className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                                <ChevronDown className="h-5 w-5 text-gray-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-gray-900 dark:text-gray-100">{user.name}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                            </div>
                        </div>
                    </button>

                    <div className="hidden text-right sm:block">
                        <div className="inline-block rounded-full border border-emerald-300/40 bg-emerald-100/70 px-3 py-1 text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/30 dark:text-emerald-200">
                            {assignedRolesCount} role{assignedRolesCount !== 1 ? 's' : ''}
                        </div>
                    </div>
                </div>
            </div>

            {isExpanded && (
                <div className="border-t border-white/20 bg-white/20 px-6 py-4 dark:border-white/10 dark:bg-white/5">
                    <div className="space-y-4">
                        <div>
                            <label className="mb-3 block text-sm font-semibold text-gray-900 dark:text-gray-100">Available Roles:</label>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                                {roles.map((role) => (
                                    <label
                                        key={role.id}
                                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/40 bg-white/50 p-3 transition-colors hover:border-blue-400/60 dark:border-white/15 dark:bg-zinc-900/40 dark:hover:border-blue-500/50"
                                    >
                                        <Checkbox
                                            checked={currentRoles.includes(role.id)}
                                            onCheckedChange={() => toggleRole(role.id)}
                                            className="h-5 w-5"
                                        />
                                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{role.name}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Button
                                onClick={handleSave}
                                disabled={processing}
                                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 hover:shadow-md"
                            >
                                <Save className="h-4 w-4" />
                                {processing ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
