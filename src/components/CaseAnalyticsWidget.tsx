import { useEffect, useState } from 'react';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';

interface Stats {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
}

interface CaseAnalyticsWidgetProps {
    refreshTrigger?: number;
}

export default function CaseAnalyticsWidget({ refreshTrigger = 0 }: CaseAnalyticsWidgetProps) {
    const { userProfile } = useAuth();
    const [stats, setStats] = useState<Stats>({ total: 0, pending: 0, inProgress: 0, completed: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            if (!userProfile) return;

            setLoading(true);
            try {
                const casesRef = collection(db, 'cases');
                const isLeadership = ['admin', 'manager'].includes(userProfile.role);

                // Base query constraints based on role
                const baseConstraints = !isLeadership && userProfile.email
                    ? [where('assignedTo', '==', userProfile.email)]
                    : [];

                // 1. Total Cases
                const totalQuery = query(casesRef, ...baseConstraints);
                const totalSnapshot = await getCountFromServer(totalQuery);

                // 2. Pending (Open)
                const pendingQuery = query(casesRef, ...baseConstraints, where('status', '==', 'open'));
                const pendingSnapshot = await getCountFromServer(pendingQuery);

                // 3. In Progress
                const inProgressQuery = query(casesRef, ...baseConstraints, where('status', '==', 'in_progress'));
                const inProgressSnapshot = await getCountFromServer(inProgressQuery);

                // 4. Completed (Closed)
                const completedQuery = query(casesRef, ...baseConstraints, where('status', '==', 'closed'));
                const completedSnapshot = await getCountFromServer(completedQuery);

                setStats({
                    total: totalSnapshot.data().count,
                    pending: pendingSnapshot.data().count,
                    inProgress: inProgressSnapshot.data().count,
                    completed: completedSnapshot.data().count
                });

            } catch (error) {
                console.error("Error fetching analytics:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [userProfile, refreshTrigger]);

    if (loading) {
        return (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-pulse">
                {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-24 bg-white rounded-xl border border-slate-200" />
                ))}
            </div>
        );
    }

    const cards = [
        {
            label: 'Total Cases',
            value: stats.total,
            icon: (
                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
            ),
            bg: 'bg-indigo-50',
            border: 'border-indigo-100',
            text: 'text-indigo-900',
            subtext: 'All time'
        },
        {
            label: 'Pending',
            value: stats.pending,
            icon: (
                <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            bg: 'bg-amber-50',
            border: 'border-amber-100',
            text: 'text-amber-900',
            subtext: 'Requires attention'
        },
        {
            label: 'In Progress',
            value: stats.inProgress,
            icon: (
                <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            ),
            bg: 'bg-blue-50',
            border: 'border-blue-100',
            text: 'text-blue-900',
            subtext: 'Actively working'
        },
        {
            label: 'Completed',
            value: stats.completed,
            icon: (
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            bg: 'bg-emerald-50',
            border: 'border-emerald-100',
            text: 'text-emerald-900',
            subtext: 'Successfully closed'
        }
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {cards.map((card, idx) => (
                <div key={idx} className={`relative overflow-hidden rounded-xl border ${card.border} bg-white p-4 shadow-sm transition-all hover:shadow-md`}>
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-medium text-slate-500">{card.label}</p>
                            <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
                        </div>
                        <div className={`rounded-lg ${card.bg} p-2`}>
                            {card.icon}
                        </div>
                    </div>
                    <div className="mt-2">
                        <span className={`text-xs font-medium ${card.text} bg-opacity-20 rounded-full px-2 py-0.5`}>
                            {card.subtext}
                        </span>
                    </div>
                </div>
            ))}
        </div>
    );
}
