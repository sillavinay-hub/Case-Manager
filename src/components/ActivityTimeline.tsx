import { useEffect, useState } from 'react';
import { ActivityService } from '../services/ActivityService';
import type { ActivityLog } from '../types';

interface ActivityTimelineProps {
    caseId: string;
}

export function ActivityTimeline({ caseId }: ActivityTimelineProps) {
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = ActivityService.subscribeToActivity(caseId, (newLogs) => {
            setLogs(newLogs);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [caseId]);

    if (loading) return <div className="text-sm text-slate-500 py-4">Loading history...</div>;

    if (logs.length === 0) {
        return (
            <div className="text-center py-6 text-slate-500 text-sm bg-slate-50 rounded-lg border border-slate-100">
                No activity recorded yet.
            </div>
        );
    }

    return (
        <div className="flow-root">
            <ul role="list" className="-mb-8">
                {logs.map((log, logIdx) => {
                    const isLast = logIdx === logs.length - 1;
                    return (
                        <li key={log.id || logIdx}>
                            <div className="relative pb-8">
                                {!isLast ? (
                                    <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
                                ) : null}
                                <div className="relative flex space-x-3">
                                    <div>
                                        <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white 
                                            ${getActionColor(log.action)}`}>
                                            {getActionIcon(log.action)}
                                        </span>
                                    </div>
                                    <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                        <div>
                                            <p className="text-sm text-slate-600">
                                                <span className="font-medium text-slate-900">{log.actorName}</span>
                                                {' '}{getActionDescription(log)}
                                            </p>
                                            {log.details.reason && (
                                                <p className="mt-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded inline-block">
                                                    Reason: {log.details.reason}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right text-sm whitespace-nowrap text-slate-500">
                                            <time dateTime={formatDate(log.timestamp).iso}>
                                                {formatDate(log.timestamp).display}
                                            </time>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

// Helpers
function getActionColor(action: ActivityLog['action']) {
    switch (action) {
        case 'created': return 'bg-green-500';
        case 'status_changed': return 'bg-blue-500';
        case 'assigned': return 'bg-purple-500';
        case 'priority_changed': return 'bg-orange-500';
        case 'updated': return 'bg-slate-500';
        default: return 'bg-gray-400';
    }
}

function getActionIcon(action: ActivityLog['action']) {
    // Ideally use proper SVG icons here
    switch (action) {
        case 'created': return <span className="text-white text-xs font-bold">+</span>;
        case 'status_changed': return <span className="text-white text-xs">S</span>;
        case 'assigned': return <span className="text-white text-xs">@</span>;
        case 'priority_changed': return <span className="text-white text-xs">!</span>;
        default: return <span className="text-white text-xs">✎</span>;
    }
}

function getActionDescription(log: ActivityLog) {
    if (log.action === 'created') return 'created this case';
    if (log.action === 'status_changed') return (
        <>
            changed status from <span className="font-medium">{log.details.before}</span> to <span className="font-medium">{log.details.after}</span>
        </>
    );
    if (log.action === 'assigned') return (
        <>
            {log.details.after ? (
                <>assigned to <span className="font-medium">{log.details.after}</span></>
            ) : (
                'unassigned this case'
            )}
        </>
    );
    if (log.action === 'priority_changed') return (
        <>
            changed priority to <span className="font-medium">{log.details.after}</span>
        </>
    );
    return 'updated this case';
}

function formatDate(timestamp: any) {
    let date;
    if (timestamp?.toDate) {
        date = timestamp.toDate();
    } else if (timestamp?.seconds) {
        date = new Date(timestamp.seconds * 1000);
    } else {
        date = new Date(timestamp);
    }

    return {
        display: date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        iso: date.toISOString()
    };
}
