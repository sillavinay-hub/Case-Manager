interface CaseAgeIndicatorProps {
    createdAt: any;
    updatedAt?: any;
    status: 'open' | 'in_progress' | 'closed' | 'on_hold';
}

function getMillis(d: any): number {
    if (!d) return 0;
    if (typeof d.toMillis === 'function') return d.toMillis();
    if (d.seconds) return d.seconds * 1000;
    return new Date(d).getTime();
}

function formatRelativeTime(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d`;
    if (hours > 0) return `${hours}h`;
    if (minutes > 0) return `${minutes}m`;
    return 'now';
}

export default function CaseAgeIndicator({ createdAt, updatedAt, status }: CaseAgeIndicatorProps) {
    const now = Date.now();
    const created = getMillis(createdAt);
    const updated = getMillis(updatedAt) || created;

    const ageMs = now - created;
    const lastActivityMs = now - updated;

    const ageDays = Math.floor(ageMs / (1000 * 60 * 60 * 24));
    const inactiveDays = Math.floor(lastActivityMs / (1000 * 60 * 60 * 24));

    // Don't show indicators for closed cases
    if (status === 'closed') {
        return (
            <span className="text-xs text-slate-400" title={`Created ${formatRelativeTime(ageMs)} ago`}>
                {formatRelativeTime(ageMs)}
            </span>
        );
    }

    // Determine urgency level
    let urgencyClass = 'text-slate-400';
    let urgencyIcon = null;
    let tooltip = `Created ${formatRelativeTime(ageMs)} ago`;

    if (inactiveDays >= 7) {
        // Stale: no activity for 7+ days
        urgencyClass = 'text-amber-600';
        urgencyIcon = (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        );
        tooltip = `Inactive for ${inactiveDays} days`;
    } else if (ageDays >= 14 && status !== 'on_hold') {
        // Old case: 14+ days old and not on hold
        urgencyClass = 'text-orange-500';
        urgencyIcon = (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        );
        tooltip = `Open for ${ageDays} days`;
    }

    return (
        <span
            className={`inline-flex items-center gap-1 text-xs font-medium ${urgencyClass}`}
            title={tooltip}
        >
            {urgencyIcon}
            {formatRelativeTime(ageMs)}
        </span>
    );
}
