import type { Case } from '../../types';

type Status = Case['status'];

interface StatusStepperProps {
    currentStatus: Status;
    size?: 'sm' | 'md';
}

const statusFlow: Status[] = ['open', 'in_progress', 'closed'];

const statusLabels: Record<Status, string> = {
    open: 'Open',
    in_progress: 'In Progress',
    closed: 'Closed',
    on_hold: 'On Hold',
};

function getStatusIndex(status: Status): number {
    if (status === 'on_hold') return 1; // On hold is treated as between open and in_progress
    return statusFlow.indexOf(status);
}

export default function StatusStepper({ currentStatus, size = 'md' }: StatusStepperProps) {
    const currentIndex = getStatusIndex(currentStatus);
    const isOnHold = currentStatus === 'on_hold';

    const sizeClasses = {
        sm: {
            step: 'h-2 w-2',
            connector: 'h-0.5 w-6',
            label: 'text-xs',
        },
        md: {
            step: 'h-3 w-3',
            connector: 'h-0.5 w-8',
            label: 'text-xs',
        },
    };

    const sizes = sizeClasses[size];

    return (
        <div className="flex items-center gap-1">
            {statusFlow.map((status, index) => {
                const isPast = index < currentIndex;
                const isCurrent = index === currentIndex && !isOnHold;
                const isCurrentOnHold = isOnHold && index === 1;

                let stepClass = 'bg-slate-200';
                let connectorClass = 'bg-slate-200';

                if (isPast) {
                    stepClass = 'bg-emerald-500';
                    connectorClass = 'bg-emerald-500';
                } else if (isCurrent) {
                    stepClass = status === 'closed' ? 'bg-slate-500' : 'bg-primary-500 ring-2 ring-primary-200';
                } else if (isCurrentOnHold) {
                    stepClass = 'bg-amber-500 ring-2 ring-amber-200';
                }

                return (
                    <div key={status} className="flex items-center">
                        <div
                            className={`${sizes.step} rounded-full transition-all ${stepClass}`}
                            title={statusLabels[status]}
                        />
                        {index < statusFlow.length - 1 && (
                            <div
                                className={`${sizes.connector} ${isPast ? connectorClass : 'bg-slate-200'} transition-all`}
                            />
                        )}
                    </div>
                );
            })}
            {isOnHold && (
                <span className="ml-2 text-xs font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                    Paused
                </span>
            )}
        </div>
    );
}
