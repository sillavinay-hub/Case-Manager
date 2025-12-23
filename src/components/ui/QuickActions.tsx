import React, { useState } from 'react';
import type { Case } from '../../types';

type Status = Case['status'];

interface QuickActionsProps {
    caseId: string;
    currentStatus: Status;
    onStatusChange: (newStatus: Status) => Promise<void>;
    onView: () => void;
    canEdit: boolean;
    isPinned?: boolean;
    onTogglePin?: () => Promise<void>;
}

// ... (statusTransitions remains same)
const statusTransitions: Record<Status, { next: Status; label: string; icon: React.ReactNode }[]> = {
    open: [
        {
            next: 'in_progress',
            label: 'Start',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />,
        },
        {
            next: 'on_hold',
            label: 'Hold',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
        },
    ],
    in_progress: [
        {
            next: 'closed',
            label: 'Close',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />,
        },
        {
            next: 'on_hold',
            label: 'Hold',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
        },
    ],
    on_hold: [
        {
            next: 'in_progress',
            label: 'Resume',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />,
        },
        {
            next: 'closed',
            label: 'Close',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />,
        },
    ],
    closed: [
        {
            next: 'open',
            label: 'Reopen',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />,
        },
    ],
};

export default function QuickActions({ caseId: _caseId, currentStatus, onStatusChange, onView, canEdit, isPinned, onTogglePin }: QuickActionsProps) {
    const [loading, setLoading] = useState<Status | null>(null);
    const [pinning, setPinning] = useState(false);
    const transitions = statusTransitions[currentStatus] || [];

    const handleStatusChange = async (newStatus: Status) => {
        if (!canEdit) return;
        setLoading(newStatus);
        try {
            await onStatusChange(newStatus);
        } finally {
            setLoading(null);
        }
    };

    const handlePin = async () => {
        if (!onTogglePin) return;
        setPinning(true);
        try {
            await onTogglePin();
        } finally {
            setPinning(false);
        }
    };

    return (
        <div className="flex items-center gap-1 opacity-100 transition-opacity">
            {/* Pin action */}
            {onTogglePin && (
                <button
                    onClick={handlePin}
                    disabled={pinning}
                    className={`p-1.5 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 ${isPinned
                        ? 'text-amber-500 hover:text-amber-600 hover:bg-amber-50'
                        : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
                        }`}
                    title={isPinned ? "Unpin case" : "Pin case"}
                >
                    {pinning ? (
                        <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                    ) : (
                        <svg className="h-4 w-4" fill={isPinned ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                    )}
                </button>
            )}

            {/* View action - always visible */}
            <button
                onClick={onView}
                className="p-1.5 text-slate-500 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400"
                title="View details"
            >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
            </button>

            {/* Quick status transitions */}
            {canEdit && transitions.map((transition) => (
                <button
                    key={transition.next}
                    onClick={() => handleStatusChange(transition.next)}
                    disabled={loading !== null}
                    className={`p-1.5 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 ${loading === transition.next
                        ? 'text-slate-300 cursor-wait'
                        : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                        }`}
                    title={transition.label}
                >
                    {loading === transition.next ? (
                        <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                    ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            {transition.icon}
                        </svg>
                    )}
                </button>
            ))}
        </div>
    );
}
