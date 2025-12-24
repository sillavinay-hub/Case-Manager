import { useEffect, useState, useCallback } from 'react';
import { collection, query, orderBy, limit, startAfter, getDocs, where, QueryConstraint, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Case, SavedView } from '../types';
import { SavedViewsService } from '../services/SavedViewsService';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    StatusBadge,
    PriorityBadge,
    Avatar,
    EmptyState,
    Button,
    LoadingOverlay,
    FilterChip,
    CaseAgeIndicator,
    StatusStepper,
    QuickActions,
    PromptDialog,
} from '../components/ui';
import CaseAnalyticsWidget from '../components/CaseAnalyticsWidget';
import RecentActivityWidget from '../components/RecentActivityWidget';

type Status = Case['status'];
type Priority = Case['priority'];

const statusLabels: Record<Status, string> = {
    open: 'Open',
    in_progress: 'In Progress',
    closed: 'Closed',
    on_hold: 'On Hold',
};

const priorityLabels: Record<Priority, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
};

export default function CaseList() {
    const { userProfile } = useAuth();
    const navigate = useNavigate();
    const [cases, setCases] = useState<Case[]>([]);
    const [lastDoc, setLastDoc] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<string>('');
    const [filterPriority, setFilterPriority] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState('');

    // Saved Views State
    const [savedViews, setSavedViews] = useState<SavedView[]>([]);
    const [showSaveViewDialog, setShowSaveViewDialog] = useState(false);
    const [savingView, setSavingView] = useState(false);
    const [analyticsRefreshTrigger, setAnalyticsRefreshTrigger] = useState(0);

    const CASES_PER_PAGE = 25;
    const isAdminOrManager = ['admin', 'manager'].includes(userProfile?.role || '');
    const canEdit = ['admin', 'manager', 'staff'].includes(userProfile?.role || '');

    const hasActiveFilters = filterStatus || filterPriority || searchTerm;

    // Fetch Saved Views
    useEffect(() => {
        const loadSavedViews = async () => {
            if (userProfile?.uid) {
                const views = await SavedViewsService.getData(userProfile.uid);
                setSavedViews(views);
            }
        };
        loadSavedViews();
    }, [userProfile?.uid]);

    const handleSaveView = async (name: string) => {
        if (!userProfile?.uid) return;
        setSavingView(true);
        try {
            await SavedViewsService.saveView(userProfile.uid, name, {
                status: filterStatus,
                priority: filterPriority,
                searchTerm
            });
            const views = await SavedViewsService.getData(userProfile.uid);
            setSavedViews(views);
            setShowSaveViewDialog(false);
        } catch (error) {
            console.error("Failed to save view:", error);
        }
        setSavingView(false);
    };

    const handleLoadView = (view: SavedView) => {
        setFilterStatus(view.filters.status || '');
        setFilterPriority(view.filters.priority || '');
        setSearchTerm(view.filters.searchTerm || '');
    };

    const handleDeleteView = async (e: React.MouseEvent, viewId: string) => {
        e.stopPropagation(); // Prevent loading the view when clicking delete
        if (!userProfile?.uid) return;
        if (!window.confirm("Are you sure you want to delete this saved view?")) return;

        try {
            await SavedViewsService.deleteView(viewId);
            const views = await SavedViewsService.getData(userProfile.uid);
            setSavedViews(views);
        } catch (error) {
            console.error("Failed to delete view:", error);
        }
    };

    const fetchCases = useCallback(async (isNextPage = false) => {
        setLoading(true);
        try {
            const baseConstraints: QueryConstraint[] = [];

            if (filterStatus) {
                baseConstraints.push(where('status', '==', filterStatus));
            }

            if (filterPriority) {
                baseConstraints.push(where('priority', '==', filterPriority));
            }

            if (!isAdminOrManager && userProfile?.email) {
                baseConstraints.push(where('assignedTo', '==', userProfile.email));
            }

            try {
                const constraints = [
                    ...baseConstraints,
                    orderBy('createdAt', 'desc'),
                    limit(CASES_PER_PAGE)
                ];

                if (isNextPage && lastDoc) {
                    constraints.push(startAfter(lastDoc));
                }

                const q = query(collection(db, 'cases'), ...constraints);
                const snapshot = await getDocs(q);

                const newCases = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Case));

                setCases(prev => isNextPage ? [...prev, ...newCases] : newCases);
                setLastDoc(snapshot.docs[snapshot.docs.length - 1]);

            } catch (error: any) {
                if (error.code === 'failed-precondition') {
                    // This is expected before the index is built.
                    console.warn("Firestore: Missing Index. Falling back to client-side sorting.");

                    const fallbackQ = query(collection(db, 'cases'), ...baseConstraints);
                    const snapshot = await getDocs(fallbackQ);

                    let allDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Case));

                    allDocs.sort((a, b) => {
                        const getMillis = (d: any) => {
                            if (!d) return 0;
                            if (typeof d.toMillis === 'function') return d.toMillis();
                            if (d.seconds) return d.seconds * 1000;
                            return new Date(d).getTime();
                        };
                        return getMillis(b.createdAt) - getMillis(a.createdAt);
                    });

                    setCases(allDocs);
                    setLastDoc(null);
                } else {
                    throw error;
                }
            }
        } catch (error: any) {
            console.error("Error fetching cases:", error);
            if (error.code === 'failed-precondition') {
                alert("Missing Database Index! Please check console.");
            }
        }
        setLoading(false);
        setInitialLoading(false);
    }, [filterStatus, filterPriority, isAdminOrManager, userProfile?.email, lastDoc]);

    useEffect(() => {
        if (userProfile) {
            setInitialLoading(true);
            setLastDoc(null);
            fetchCases();
        }
    }, [filterStatus, filterPriority, userProfile]);

    const handleQuickStatusChange = async (caseId: string, newStatus: Status) => {
        const docRef = doc(db, 'cases', caseId);
        await updateDoc(docRef, {
            status: newStatus,
            updatedAt: new Date().toISOString()
        });
        setCases(prev => prev.map(c =>
            c.id === caseId ? { ...c, status: newStatus } : c
        ));
        setAnalyticsRefreshTrigger(prev => prev + 1);
    };

    const handleTogglePin = async (caseId: string) => {
        if (!userProfile?.uid) return;
        const c = cases.find(c => c.id === caseId);
        if (!c) return;

        const currentPinned = c.pinnedBy || [];
        const isPinned = currentPinned.includes(userProfile.uid);
        let newPinnedBy;

        if (isPinned) {
            newPinnedBy = currentPinned.filter(id => id !== userProfile.uid);
        } else {
            newPinnedBy = [...currentPinned, userProfile.uid];
        }

        const docRef = doc(db, 'cases', caseId);
        await updateDoc(docRef, {
            pinnedBy: newPinnedBy
        });

        setCases(prev => prev.map(c =>
            c.id === caseId ? { ...c, pinnedBy: newPinnedBy } : c
        ));
    };

    const resetFilters = () => {
        setFilterStatus('');
        setFilterPriority('');
        setSearchTerm('');
    };

    const filteredCases = cases.filter(c =>
        (c.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (c.caseId?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    const pinnedCases = cases.filter(c => c.pinnedBy?.includes(userProfile?.uid || ''));

    const dashboardTitle = isAdminOrManager ? 'All Cases' : 'My Assigned Cases';
    const canCreateCase = userProfile?.role !== 'viewer';

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">{dashboardTitle}</h1>
                    <p className="text-sm text-slate-500">
                        {isAdminOrManager
                            ? 'View and manage all cases in the system'
                            : `Cases assigned to ${userProfile?.email}`
                        }
                    </p>
                </div>
                {canCreateCase && (
                    <Link to="/cases/new">
                        <Button variant="primary" size="sm">
                            <svg className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            New Case
                        </Button>
                    </Link>
                )}
            </div>

            {/* Analytics Widget */}
            <CaseAnalyticsWidget refreshTrigger={analyticsRefreshTrigger} />

            {/* Pinned Cases Section */}
            {pinnedCases.length > 0 && !hasActiveFilters && (
                <div className="mb-6">
                    <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                        <svg className="h-4 w-4 text-amber-500" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                        </svg>
                        Pinned Cases
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {pinnedCases.map(c => (
                            <div key={`pinned-${c.id}`} className="bg-white p-4 rounded-lg border border-amber-200 shadow-sm hover:shadow-md transition-shadow relative group">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-2">
                                        <StatusBadge status={c.status} size="sm" />
                                        <span className="text-xs font-mono text-slate-500">{c.caseId}</span>
                                    </div>
                                    <button
                                        onClick={() => handleTogglePin(c.id)}
                                        className="text-amber-500 hover:text-amber-600 p-1 rounded-full hover:bg-amber-50"
                                        title="Unpin"
                                    >
                                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                        </svg>
                                    </button>
                                </div>
                                <Link to={`/cases/${c.id}`} className="block font-medium text-slate-900 hover:text-primary-600 mb-2 truncate">
                                    {c.title}
                                </Link>
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                    <div className="flex items-center gap-2">
                                        <PriorityBadge priority={c.priority} showLabel={false} />
                                        <span>{new Date(c.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                    {c.assignedTo && <Avatar email={c.assignedTo} size="sm" />}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Saved Views Bar (if any) */}
            {savedViews.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                    <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Saved Views:</span>
                    {savedViews.map(view => (
                        <div
                            key={view.id}
                            onClick={() => handleLoadView(view)}
                            className="group flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600 hover:border-primary-300 hover:text-primary-600 cursor-pointer transition-colors whitespace-nowrap"
                        >
                            <span>{view.name}</span>
                            <button
                                onClick={(e) => handleDeleteView(e, view.id)}
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity"
                                title="Delete View"
                            >
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Compact Filter Bar */}
            <div className="bg-white rounded-lg border border-slate-200 p-3">
                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Search */}
                    <div className="relative flex-grow">
                        <svg
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search cases..."
                            className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Status Filter */}
                    <select
                        className="px-2.5 py-1.5 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow min-w-[130px]"
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                    >
                        <option value="">All Statuses</option>
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="closed">Closed</option>
                        <option value="on_hold">On Hold</option>
                    </select>

                    {/* Priority Filter */}
                    <select
                        className="px-2.5 py-1.5 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow min-w-[130px]"
                        value={filterPriority}
                        onChange={e => setFilterPriority(e.target.value)}
                    >
                        <option value="">All Priorities</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                    </select>

                    <div className="flex items-center gap-2 ml-auto">
                        {hasActiveFilters && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setShowSaveViewDialog(true)}
                                className="whitespace-nowrap"
                            >
                                <svg className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                                </svg>
                                Save View
                            </Button>
                        )}
                    </div>
                </div>

                {/* Active Filter Chips */}
                {hasActiveFilters && (
                    <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100">
                        <span className="text-xs text-slate-500">Active filters:</span>
                        {filterStatus && (
                            <FilterChip
                                label="Status"
                                value={statusLabels[filterStatus as Status]}
                                onRemove={() => setFilterStatus('')}
                            />
                        )}
                        {filterPriority && (
                            <FilterChip
                                label="Priority"
                                value={priorityLabels[filterPriority as Priority]}
                                onRemove={() => setFilterPriority('')}
                            />
                        )}
                        {searchTerm && (
                            <FilterChip
                                label="Search"
                                value={searchTerm.length > 15 ? searchTerm.slice(0, 15) + '...' : searchTerm}
                                onRemove={() => setSearchTerm('')}
                            />
                        )}
                        <button
                            onClick={resetFilters}
                            className="text-xs text-slate-500 hover:text-slate-700 underline ml-2 transition-colors"
                        >
                            Reset all
                        </button>
                    </div>
                )}
            </div>

            {/* Loading State */}
            {initialLoading && <LoadingOverlay message="Loading cases..." />}

            {/* Empty State */}
            {!initialLoading && filteredCases.length === 0 && (
                <div className="bg-white rounded-lg border border-slate-200">
                    <EmptyState
                        title={hasActiveFilters ? 'No matching cases' : 'No cases found'}
                        description={
                            hasActiveFilters
                                ? 'Try adjusting your filters or search term.'
                                : isAdminOrManager
                                    ? 'There are no cases in the system yet. Create one to get started.'
                                    : `You don't have any cases assigned to you yet.`
                        }
                        action={canCreateCase && !hasActiveFilters ? { label: 'Create New Case', href: '/cases/new' } : undefined}
                    />
                </div>
            )}

            {/* Cases Table */}
            {!initialLoading && filteredCases.length > 0 && (
                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200">
                            <thead>
                                <tr className="bg-slate-50/80">
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24">
                                        ID
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                        Case
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-32">
                                        Progress
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-20">
                                        Priority
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-40">
                                        Assigned
                                    </th>
                                    <th className="px-3 py-2.5 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-16">
                                        Age
                                    </th>
                                    <th className="px-3 py-2.5 text-right text-xs font-medium text-slate-500 uppercase tracking-wider w-28">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredCases.map(c => {
                                    const isUnassigned = !c.assignedTo;
                                    const isHighPriority = c.priority === 'high';
                                    const isPinned = c.pinnedBy?.includes(userProfile?.uid || '') || false;

                                    return (
                                        <tr
                                            key={c.id}
                                            className={`group transition-colors hover:bg-slate-50 ${isUnassigned && isAdminOrManager ? 'bg-amber-50/30' : ''
                                                } ${isHighPriority && c.status !== 'closed' ? 'border-l-2 border-l-red-400' : ''}`}
                                        >
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    {isPinned && <span className="text-amber-500">★</span>}
                                                    <span className="text-xs font-mono text-slate-500">
                                                        {c.caseId}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <div className="flex flex-col">
                                                    <Link
                                                        to={`/cases/${c.id}`}
                                                        className="text-sm font-medium text-slate-900 hover:text-primary-600 transition-colors truncate max-w-xs"
                                                    >
                                                        {c.title}
                                                    </Link>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <StatusBadge status={c.status} size="sm" />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <StatusStepper currentStatus={c.status} size="sm" />
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <PriorityBadge priority={c.priority} showLabel={false} />
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                {c.assignedTo ? (
                                                    <Avatar email={c.assignedTo} size="sm" showName />
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs text-amber-600">
                                                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                        </svg>
                                                        Unassigned
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <CaseAgeIndicator
                                                    createdAt={c.createdAt}
                                                    updatedAt={c.updatedAt}
                                                    status={c.status}
                                                />
                                            </td>
                                            <td className="px-3 py-2.5 whitespace-nowrap text-right">
                                                <QuickActions
                                                    caseId={c.id}
                                                    currentStatus={c.status}
                                                    onStatusChange={(newStatus) => handleQuickStatusChange(c.id, newStatus)}
                                                    onView={() => navigate(`/cases/${c.id}`)}
                                                    canEdit={canEdit}
                                                    isPinned={isPinned}
                                                    onTogglePin={() => handleTogglePin(c.id)}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Table footer with count */}
                    <div className="px-3 py-2.5 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between">
                        <p className="text-xs text-slate-500">
                            <span className="font-medium">{filteredCases.length}</span> case{filteredCases.length !== 1 ? 's' : ''}
                            {hasActiveFilters && ' (filtered)'}
                        </p>
                        {lastDoc && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => fetchCases(true)}
                                loading={loading}
                            >
                                Load More
                            </Button>
                        )}
                    </div>
                </div>
            )}

            {/* Inline loading for pagination */}
            {loading && !initialLoading && (
                <div className="flex justify-center py-2">
                    <span className="text-xs text-slate-500">Loading more...</span>
                </div>
            )}

            <div className="mt-8">
                <RecentActivityWidget />
            </div>

            <PromptDialog
                isOpen={showSaveViewDialog}
                title="Save Filter View"
                message="Give this view a name to easily access it later."
                placeholder="e.g. My Urgent Cases"
                confirmLabel="Save View"
                onConfirm={handleSaveView}
                onCancel={() => setShowSaveViewDialog(false)}
                loading={savingView}
            />
        </div>
    );
}
