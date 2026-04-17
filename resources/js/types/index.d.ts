import { LucideIcon } from 'lucide-react';
import type { Config } from 'ziggy-js';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href?: string;
    icon?: LucideIcon | null;
    children?: NavItem[];
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    appName?: string;
    ziggy: Config & { location: string };
    sidebarOpen: boolean;
    unreadNotificationsCount: number;
    latestUnreadNotificationId?: string | null;
    justLoggedIn: boolean;
    [key: string]: unknown;
    auth: {
        user: {
            id: number;
            name: string;
            email: string;
            roles: { id: number; name: string }[];
        } | null;
    };
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export type Role = {
    id: number;
    name: string;
};

export type User = {
    id: number;
    name: string;
    email: string;
    roles: Role[];
};

export type RoleAssignProps = {
    users: {
        id: number;
        name: string;
        roles: { id: number; name: string }[];
    }[];
    roles: {
        id: number;
        name: string;
    }[];
};

export type PageProps = {
    users: User[];
    roles: Role[];
    auth?: {
        user?: User;
    };
    [key: string]: any; // Index signature untuk allow additional properties
};

export type PaginatedData<T> = {
    data: T[];
    meta: {
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
};

export type Barang = {
    id_barang: number;
    nama_barang: string;
    stok_tersedia: number;
    satuan: string;
};
