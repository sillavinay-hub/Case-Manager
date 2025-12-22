import type { Role } from '../../types';

const roleConfig: Record<Role, { label: string; className: string }> = {
    admin: {
        label: 'Admin',
        className: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    },
    manager: {
        label: 'Manager',
        className: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    },
    staff: {
        label: 'Staff',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    },
    viewer: {
        label: 'Viewer',
        className: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    },
};

interface RoleBadgeProps {
    role: Role;
    size?: 'sm' | 'md';
}

export default function RoleBadge({ role, size = 'sm' }: RoleBadgeProps) {
    const config = roleConfig[role];
    const sizeClasses = size === 'sm'
        ? 'px-2 py-0.5 text-xs'
        : 'px-2.5 py-1 text-sm';

    return (
        <span
            className={`inline-flex items-center font-medium rounded-full ring-1 ring-inset ${config.className} ${sizeClasses}`}
        >
            {config.label}
        </span>
    );
}
