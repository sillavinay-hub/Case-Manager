import type { Case } from '../../types';

type Priority = Case['priority'];

const priorityConfig: Record<Priority, { label: string; className: string; icon: string }> = {
    low: {
        label: 'Low',
        className: 'text-slate-600',
        icon: '○',
    },
    medium: {
        label: 'Medium',
        className: 'text-amber-600',
        icon: '◐',
    },
    high: {
        label: 'High',
        className: 'text-red-600',
        icon: '●',
    },
};

interface PriorityBadgeProps {
    priority: Priority;
    showLabel?: boolean;
}

export default function PriorityBadge({ priority, showLabel = true }: PriorityBadgeProps) {
    const config = priorityConfig[priority];

    return (
        <span className={`inline-flex items-center gap-1.5 font-medium ${config.className}`}>
            <span className="text-xs">{config.icon}</span>
            {showLabel && <span className="text-sm">{config.label}</span>}
        </span>
    );
}
