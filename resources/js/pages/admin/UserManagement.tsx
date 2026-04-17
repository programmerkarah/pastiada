import { PageContainer } from '@/components/page-container';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Role, type User } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ChevronDown, Mail, Save, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

type PageProps = {
    users: string | User[];
    roles: string | Role[];
    success?: string;
    error?: string;
};

export default function UserManagement() {
    const { users: encodedUsers, roles: encodedRoles, success, error } = usePage<PageProps>().props;
    const hasShownToast = useRef(false);
    const [expandedUsers, setExpandedUsers] = useState<Set<number>>(new Set());
    const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set());
    const [batchRoleId, setBatchRoleId] = useState<string>('');

    const {
        data: _data,
        setData: _setData,
        post: _post,
        processing: _processing,
    } = useForm({
        assignments: '',
    });

    let userArr: User[] = [];
    let rolesArr: Role[] = [];

    try {
        if (typeof encodedUsers === 'string' && encodedUsers.length > 0) {
            const decoded = JSON.parse(atob(encodedUsers));
            userArr = Array.isArray(decoded) ? decoded : [decoded];
        } else if (Array.isArray(encodedUsers)) {
            userArr = encodedUsers;
        }

        if (typeof encodedRoles === 'string' && encodedRoles.length > 0) {
            const decoded = JSON.parse(atob(encodedRoles));
            rolesArr = Array.isArray(decoded) ? decoded : [decoded];
        } else if (Array.isArray(encodedRoles)) {
            rolesArr = encodedRoles;
        }
    } catch (e) {
        console.error('Error decoding data:', e);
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
        { title: 'Kelola User', href: '/admin/user-management' },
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
            <Head title="Kelola User" />
            <div className="space-y-6">
                <PageHeader title="Kelola User" description="Kelola profil user, role, password, dan akses sistem" icon={Users} />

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
                                    <h2 className="font-semibold text-gray-900 dark:text-gray-100">Kelola User</h2>
                                </div>
                                <div className="hidden text-sm text-gray-600 md:block dark:text-gray-400">
                                    {selectedUsers.size > 0 && `${selectedUsers.size} dipilih`}
                                </div>
                            </div>
                        </div>

                        <div className="divide-y divide-white/20 dark:divide-white/10">
                            {userArr && userArr.length > 0 ? (
                                userArr.map((user) => (
                                    <UserManagementCard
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

function UserManagementCard({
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

    const [editMode, setEditMode] = useState(false);
    const [editUsername, setEditUsername] = useState((user.username as string) || '');
    const [editEmail, setEditEmail] = useState((user.email as string) || '');
    const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});

    const {
        data,
        setData,
        post,
        processing,
        errors: _errors,
    } = useForm({
        assignments: encrypt([
            {
                user_id: user.id,
                roles: Array.isArray(user.roles) ? user.roles.map((role: any) => role.id) : [],
            },
        ]),
        mode: 'sync',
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

    const [isLoadingProfile, setIsLoadingProfile] = useState(false);
    const [isLoadingReset, setIsLoadingReset] = useState(false);

    const handleSaveProfile = async () => {
        const updatedData: any = {};
        if (editUsername !== user.username) {
            updatedData.username = editUsername;
        }
        if (editEmail !== user.email) {
            updatedData.email = editEmail;
        }

        if (Object.keys(updatedData).length === 0) {
            toast.info('Tidak ada perubahan');
            return;
        }

        setIsLoadingProfile(true);
        setProfileErrors({});

        router.post(route('admin.update-user-profile', { user: user.id }), updatedData, {
            onSuccess: () => {
                setEditMode(false);
                setIsLoadingProfile(false);
                toast.success('Profil user berhasil diperbarui');
            },
            onError: (errors: any) => {
                setIsLoadingProfile(false);
                setProfileErrors(errors);
                toast.error('Gagal memperbarui profil');
            },
        });
    };

    const handleResetPassword = () => {
        if (confirm(`Kirim email reset password ke ${user.email}?`)) {
            setIsLoadingReset(true);
            router.post(
                route('admin.reset-password', { user: user.id }),
                {},
                {
                    onSuccess: () => {
                        setIsLoadingReset(false);
                        toast.success('Email reset password telah dikirim');
                    },
                    onError: () => {
                        setIsLoadingReset(false);
                        toast.error('Gagal mengirim email reset password');
                    },
                },
            );
        }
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
                    <div className="space-y-6">
                        {/* Profile Edit Section */}
                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <label className="text-sm font-semibold text-gray-900 dark:text-gray-100">Profil User</label>
                                <Button
                                    onClick={() => {
                                        setEditMode(!editMode);
                                        if (editMode) {
                                            setEditUsername((user.username as string) || '');
                                            setEditEmail((user.email as string) || '');
                                        }
                                    }}
                                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                                >
                                    {editMode ? 'Batal' : 'Edit'}
                                </Button>
                            </div>

                            {editMode ? (
                                <div className="space-y-3 rounded-lg border border-indigo-200/40 bg-indigo-50/30 p-4 dark:border-indigo-500/20 dark:bg-indigo-950/20">
                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
                                        <Input
                                            type="text"
                                            value={editUsername}
                                            onChange={(e) => setEditUsername(e.target.value)}
                                            className="rounded-lg border border-indigo-200/40 bg-white/80 dark:border-indigo-500/20 dark:bg-zinc-900/50"
                                            placeholder="Username baru"
                                        />
                                        {profileErrors.username && (
                                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">{profileErrors.username}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                                        <Input
                                            type="email"
                                            value={editEmail}
                                            onChange={(e) => setEditEmail(e.target.value)}
                                            className="rounded-lg border border-indigo-200/40 bg-white/80 dark:border-indigo-500/20 dark:bg-zinc-900/50"
                                            placeholder="Email baru"
                                        />
                                        {profileErrors.email && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{profileErrors.email}</p>}
                                    </div>

                                    <div className="flex justify-end">
                                        <Button
                                            onClick={handleSaveProfile}
                                            disabled={isLoadingProfile}
                                            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
                                        >
                                            <Save className="h-4 w-4" />
                                            Simpan Perubahan
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200/40 bg-gray-50/30 p-4 sm:grid-cols-2 dark:border-gray-700/40 dark:bg-gray-950/20">
                                    <div>
                                        <p className="text-xs text-gray-600 dark:text-gray-400">Username</p>
                                        <p className="font-medium text-gray-900 dark:text-gray-100">{(user.username as string) || ''}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-600 dark:text-gray-400">Email</p>
                                        <p className="font-medium text-gray-900 dark:text-gray-100">{user.email}</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Reset Password Section */}
                        <div>
                            <label className="mb-3 block text-sm font-semibold text-gray-900 dark:text-gray-100">Reset Password</label>
                            <Button
                                onClick={handleResetPassword}
                                disabled={isLoadingReset}
                                className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                            >
                                <Mail className="h-4 w-4" />
                                {isLoadingReset ? 'Mengirim...' : 'Kirim Email Reset Password'}
                            </Button>
                            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                                User akan menerima email dengan link untuk mengatur password baru
                            </p>
                        </div>

                        {/* Role Management Section */}
                        <div>
                            <label className="mb-3 block text-sm font-semibold text-gray-900 dark:text-gray-100">Kelola Role</label>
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

                        {/* Save Button */}
                        <div className="flex justify-end border-t border-white/20 pt-4 dark:border-white/10">
                            <Button
                                onClick={handleSave}
                                disabled={processing}
                                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 font-semibold text-white shadow-sm transition-all hover:bg-emerald-700 hover:shadow-md"
                            >
                                <Save className="h-4 w-4" />
                                {processing ? 'Menyimpan...' : 'Simpan Role'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
