import type { Case } from '../../types';

type Status = Case['status'];

const statusConfig: Record<Status, { label: string; className: string; dot: string }> = {
    open: {
        label: 'Open',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        dot: 'bg-emerald-500',
    },
    in_progress: {
        label: 'In Progress',
        className: 'bg-blue-50 text-blue-700 ring-blue-600/20',
        dot: 'bg-blue-500',
    },
    closed: {
        label: 'Closed',
        className: 'bg-slate-100 text-slate-500 ring-slate-400/20',
        dot: 'bg-slate-400',
    },
    on_hold: {
        label: 'On Hold',
        className: 'bg-amber-50 text-amber-700 ring-amber-600/20',
        dot: 'bg-amber-500',
    },
};

interface StatusBadgeProps {
    status: Status;
    size?: 'sm' | 'md';
    showDot?: boolean;
}

export default function StatusBadge({ status, size = 'sm', showDot = true }: StatusBadgeProps) {
    const config = statusConfig[status];
    const sizeClasses = size === 'sm'
        ? 'px-2 py-0.5 text-xs'
        : 'px-2.5 py-1 text-sm';

    const dotSize = size === 'sm' ? 'h-1.5 w-1.5' : 'h-2 w-2';

    return (
        <span
            className={`inline-flex items-center gap-1.5 font-medium rounded-full ring-1 ring-inset transition-colors ${config.className} ${sizeClasses}`}
        >
            {showDot && (
                <span className={`${dotSize} rounded-full ${config.dot}`} aria-hidden="true" />
            )}
            {config.label}
        </span>
    );
}
