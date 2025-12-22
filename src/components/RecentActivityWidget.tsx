// Removing date-fns dependency
import { useEffect, useState } from 'react';
import { ActivityService } from '../services/ActivityService';
import type { ActivityLog } from '../types';
import { Link } from 'react-router-dom';
import { Avatar } from './ui';

export default function RecentActivityWidget() {
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            const recent = await ActivityService.getRecentLogs(10);
            setLogs(recent);
            setLoading(false);
        };
        fetchLogs();
    }, []);

    if (loading) return (
        <div className="bg-white rounded-lg border border-slate-200 p-4 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-1/3 mb-4"></div>
            <div className="space-y-3">
                <div className="h-10 bg-slate-50 rounded"></div>
                <div className="h-10 bg-slate-50 rounded"></div>
                <div className="h-10 bg-slate-50 rounded"></div>
            </div>
        </div>
    );

    if (logs.length === 0) return null;

    return (
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="text-sm font-semibold text-slate-800">Recent Activity</h3>
                <span className="text-xs text-slate-500">Last 10 updates</span>
            </div>
            <div className="divide-y divide-slate-50">
                {logs.map(log => (
                    <div key={log.id} className="p-3 hover:bg-slate-50 transition-colors">
                        <div className="flex gap-3">
                            <div className="flex-shrink-0 mt-0.5">
                                <Avatar email={log.userId} size="sm" showName={false} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-slate-900 truncate">
                                    <span className="font-medium text-slate-700">
                                        {log.actorName || log.actorEmail?.split('@')[0] || log.userId?.split('@')[0] || 'Unknown'}
                                    </span>
                                    {log.actorRole && (
                                        <span className={`ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium capitalize
                                            ${log.actorRole === 'admin' ? 'bg-purple-100 text-purple-700' :
                                                log.actorRole === 'manager' ? 'bg-blue-100 text-blue-700' :
                                                    'bg-slate-100 text-slate-600'}`}>
                                            {log.actorRole}
                                        </span>
                                    )}
                                    {' '}
                                    <span className="text-slate-500">{getActivityText(log)}</span>
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                    <Link
                                        to={`/cases/${log.caseId}`}
                                        className="text-[10px] font-mono text-primary-600 hover:text-primary-700 hover:underline max-w-[150px] truncate"
                                    >
                                        {log.caseTitle || `View Case`}
                                    </Link>
                                    <span className="text-[10px] text-slate-400">•</span>
                                    <span className="text-[10px] text-slate-400">
                                        {formatTimeAgo(new Date(log.timestamp))}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function getActivityText(log: ActivityLog): string {
    switch (log.action) {
        case 'created': return 'created this case';
        case 'status_changed':
            return `changed status to ${log.details.after}`;
        case 'priority_changed':
            return `changed priority to ${log.details.after}`;
        case 'assigned':
            return `assigned to ${log.details.after || 'unassigned'}`;
        case 'commented':
            return 'added a comment';
        case 'updated':
            return 'updated case details';
        default:
            return 'updated the case';
    }
}

function formatTimeAgo(date: Date): string {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
}
