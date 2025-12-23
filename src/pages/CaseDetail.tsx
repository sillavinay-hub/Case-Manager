import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Case } from '../types';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge, Avatar, Button, Tooltip, LoadingOverlay, StatusStepper, ConfirmDialog } from '../components/ui';

import { ActivityService } from '../services/ActivityService';
import { ActivityTimeline } from '../components/ActivityTimeline';
import { NotificationService } from '../services/NotificationService';

// Helper component to fetch and select users
const UsersDropdown = ({ value, onChange, disabled }: { value: string; onChange: (val: string) => void; disabled?: boolean }) => {
    const [users, setUsers] = useState<{ email: string; name: string; role?: string }[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUsers = async () => {
            const snapshot = await getDocs(collection(db, 'users'));
            const loadedUsers = snapshot.docs.map(d => ({
                email: d.data().email,
                name: d.data().name,
                role: d.data().role
            }));
            setUsers(loadedUsers.filter(u => u.role !== 'viewer'));
            setLoading(false);
        };
        fetchUsers();
    }, []);

    return (
        <select
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled || loading}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
        >
            <option value="">Unassigned</option>
            {users.map(u => (
                <option key={u.email} value={u.email}>
                    {u.name} ({u.email})
                </option>
            ))}
        </select>
    );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                {title}
            </h3>
        </div>
        <div className="p-6">
            {children}
        </div>
    </div>
);

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
        <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
            {label}
        </label>
        <div>{children}</div>
    </div>
);

export default function CaseDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    // ...
    const { userProfile } = useAuth();
    const [caseData, setCaseData] = useState<Case | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState<Partial<Case>>({});
    const [showCloseConfirm, setShowCloseConfirm] = useState(false);
    const [pendingSave, setPendingSave] = useState(false);

    const canEdit = ['admin', 'manager', 'staff'].includes(userProfile?.role || '');
    const canAssign = ['admin', 'manager'].includes(userProfile?.role || '');
    const isViewer = userProfile?.role === 'viewer';

    useEffect(() => {
        const fetchCase = async () => {
            if (!id) return;
            try {
                const docRef = doc(db, 'cases', id);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = { id: docSnap.id, ...docSnap.data() } as Case;
                    setCaseData(data);
                    setFormData(data);
                } else {
                    navigate('/cases');
                }
            } catch (e) {
                console.error("Error fetching case:", e);
            }
            setLoading(false);
        };
        fetchCase();
    }, [id, navigate]);

    // ... (existing imports)

    // ...

    // Helper for notifications
    const notifyStatusChange = async (cId: string, caseTitle: string, assignedToEmail: string | undefined, newStatus: string, actor: any) => {
        try {
            // 1. Notify Assignee
            if (assignedToEmail) {
                const q = query(collection(db, 'users'), where('email', '==', assignedToEmail));
                const snapshot = await getDocs(q);
                if (!snapshot.empty) {
                    const targetUserId = snapshot.docs[0].id;
                    if (targetUserId !== actor?.uid) {
                        await NotificationService.notifyUser(targetUserId, {
                            type: 'status_change',
                            caseId: cId,
                            caseTitle: caseTitle || 'Case',
                            message: `Status updated to ${newStatus}`,
                            link: `/cases/${cId}`
                        });
                    }
                }
            }

            // 2. Notify Leadership (Admins & Managers)
            const leadershipQuery = query(
                collection(db, 'users'),
                where('role', 'in', ['admin', 'manager'])
            );
            const leadershipSnapshot = await getDocs(leadershipQuery);

            const notifyPromises = leadershipSnapshot.docs.map(async (doc) => {
                const leaderId = doc.id;
                const isAssignee = doc.data().email === assignedToEmail;
                // Don't notify if actor or if they were already notified as assignee
                if (leaderId !== actor?.uid && !isAssignee) {
                    await NotificationService.notifyUser(leaderId, {
                        type: 'status_change',
                        caseId: cId,
                        caseTitle: caseTitle || 'Case',
                        message: `Case status updated to ${newStatus} by ${actor?.name}`,
                        link: `/cases/${cId}`
                    });
                }
            });
            await Promise.all(notifyPromises);
        } catch (err) {
            console.error("Error sending notification:", err);
        }
    };

    const processUpdate = async (reason?: string) => {
        if (!id || !caseData) return;

        setSaving(true);
        setSaveError(null);
        setSaveSuccess(false);

        try {
            const docRef = doc(db, 'cases', id);
            await updateDoc(docRef, {
                ...formData,
                updatedAt: new Date().toISOString()
            });

            // Calculate diff and log activity
            const changes: any[] = [];
            if (formData.status && formData.status !== caseData.status) {
                changes.push({
                    action: 'status_changed',
                    details: { field: 'status', before: caseData.status, after: formData.status, reason }
                });
            }
            if (formData.priority && formData.priority !== caseData.priority) {
                changes.push({
                    action: 'priority_changed',
                    details: { field: 'priority', before: caseData.priority, after: formData.priority, reason }
                });
            }
            if (formData.assignedTo !== caseData.assignedTo) {
                changes.push({
                    action: 'assigned',
                    details: { field: 'assignedTo', before: caseData.assignedTo, after: formData.assignedTo, reason }
                });
            }

            // If just updating text fields but no specific status/priority/assign change, generic update
            if (changes.length === 0 && (formData.title !== caseData.title || formData.description !== caseData.description)) {
                changes.push({ action: 'updated', details: { message: 'Updated case details', reason } });
            }

            // Execute logs and notifications
            for (const change of changes) {
                // Log activity
                await ActivityService.logActivity(id, {
                    action: change.action,
                    userId: userProfile?.uid || 'system',
                    actorId: userProfile?.uid || 'system',
                    actorEmail: userProfile?.email || 'system',
                    actorName: userProfile?.name || 'System',
                    actorRole: userProfile?.role || 'system',
                    caseTitle: formData.title || caseData.title || 'Case',
                    details: change.details
                });

                // Notifications
                try {
                    // Notify on Assignment
                    if (change.action === 'assigned' && change.details.after) {
                        // We need the UID of the assignee. 
                        // Since we only store email, we query for the user.
                        const q = query(collection(db, 'users'), where('email', '==', change.details.after));
                        const snapshot = await getDocs(q);
                        if (!snapshot.empty) {
                            const targetUserId = snapshot.docs[0].id; // UID is doc ID
                            if (targetUserId !== userProfile?.uid) { // Don't notify self
                                await NotificationService.notifyUser(targetUserId, {
                                    type: 'assignment',
                                    caseId: id,
                                    caseTitle: formData.title || caseData.title || 'Case',
                                    message: `${userProfile?.name || 'Someone'} assigned a case to you`,
                                    link: `/cases/${id}`
                                });
                            }
                        }
                    }

                    // Notify on Status Change via Helper
                    if (change.action === 'status_changed') {
                        await notifyStatusChange(
                            id,
                            formData.title || caseData.title,
                            caseData.assignedTo,
                            change.details.after,
                            userProfile
                        );
                    }
                } catch (err) {
                    console.error("Error sending notification:", err);
                }
            }

            setCaseData({ ...caseData, ...formData } as Case);
            setEditMode(false);
            setPendingSave(false);
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (e: any) {
            console.error("Error updating case:", e);
            setSaveError(e.message || 'Failed to save changes');
        }
        setSaving(false);
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();

        // Check if critical fields changed
        const isCriticalChange =
            (formData.status && formData.status !== caseData?.status) ||
            (formData.assignedTo !== caseData?.assignedTo);

        if (isCriticalChange) {
            setPendingSave(true);
        } else {
            await processUpdate();
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleCancel = () => {
        setEditMode(false);
        setFormData(caseData || {});
        setSaveError(null);
    };

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto">
                <LoadingOverlay message="Loading case details..." />
            </div>
        );
    }

    if (!caseData) {
        return (
            <div className="max-w-4xl mx-auto text-center py-12">
                <p className="text-slate-500">Case not found</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Back button and header */}
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/cases')}
                    className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 transition-colors"
                >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Cases
                </button>
            </div>

            {/* Success/Error notifications */}
            {saveSuccess && (
                <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className="text-sm font-medium">Changes saved successfully</span>
                </div>
            )}

            {saveError && (
                <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium">{saveError}</span>
                    <button onClick={() => setSaveError(null)} className="ml-auto text-red-500 hover:text-red-700">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            )}

            {/* Main card */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                {/* Card header */}
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="text-sm font-mono text-slate-500 bg-slate-100 px-2 py-1 rounded">
                            {caseData.caseId}
                        </span>
                        <h1 className="text-xl font-semibold text-slate-900">
                            {editMode ? 'Edit Case' : caseData.title}
                        </h1>
                    </div>
                    <div className="flex items-center gap-2">
                        {!editMode && (
                            <Tooltip
                                content={isViewer ? "Viewers cannot edit cases" : ""}
                                disabled={canEdit}
                            >
                                <Button
                                    variant="primary"
                                    onClick={() => setEditMode(true)}
                                    disabled={!canEdit}
                                >
                                    <svg className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                    </svg>
                                    Edit
                                </Button>
                            </Tooltip>
                        )}
                    </div>
                </div>

                {/* Card body */}
                <div className="p-6">
                    {editMode ? (
                        <form onSubmit={handleUpdate} className="space-y-8">
                            {/* Overview Section */}
                            <Section title="Overview">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                                        <input
                                            name="title"
                                            value={formData.title || ''}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                                        <textarea
                                            name="description"
                                            value={formData.description || ''}
                                            onChange={handleChange}
                                            rows={4}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                        />
                                    </div>
                                </div>
                            </Section>

                            {/* Status & Priority Section */}
                            <Section title="Status & Priority">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                                        <select
                                            name="status"
                                            value={formData.status}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value="open">Open</option>
                                            <option value="in_progress">In Progress</option>
                                            <option value="closed">Closed</option>
                                            <option value="on_hold">On Hold</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
                                        <select
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleChange}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                        >
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                        </select>
                                    </div>
                                </div>
                            </Section>

                            {/* Assignment Section */}
                            <Section title="Assignment">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Assigned To</label>
                                    <Tooltip
                                        content={!canAssign ? "Only admins and managers can reassign cases" : ""}
                                        disabled={canAssign}
                                    >
                                        <div>
                                            <UsersDropdown
                                                value={formData.assignedTo || ''}
                                                onChange={(email) => setFormData({ ...formData, assignedTo: email })}
                                                disabled={!canAssign}
                                            />
                                        </div>
                                    </Tooltip>
                                    {!canAssign && (
                                        <p className="mt-1.5 text-xs text-slate-500">
                                            Only admins and managers can change case assignments.
                                        </p>
                                    )}
                                </div>
                            </Section>

                            {/* Form actions */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                                <Button variant="secondary" type="button" onClick={handleCancel} disabled={saving}>
                                    Cancel
                                </Button>
                                <Button variant="primary" type="submit" loading={saving}>
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-8">
                            {/* Read-only indicator for viewers */}
                            {isViewer && (
                                <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg text-slate-600 text-sm">
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    You have read-only access to this case
                                </div>
                            )}

                            {/* Overview Section */}
                            <Section title="Overview">
                                <div className="space-y-4">
                                    <Field label="Title">
                                        <p className="text-slate-900">{caseData.title}</p>
                                    </Field>
                                    <Field label="Description">
                                        <div className="p-4 bg-slate-50 rounded-lg text-slate-700 whitespace-pre-wrap">
                                            {caseData.description || <span className="text-slate-400 italic">No description provided</span>}
                                        </div>
                                    </Field>
                                </div>
                            </Section>

                            {/* Status & Priority Section */}
                            <Section title="Status & Priority">
                                <div className="space-y-4">
                                    <Field label="Progress">
                                        <div className="flex items-center gap-4 mt-1">
                                            <StatusStepper currentStatus={caseData.status} size="md" />
                                            <StatusBadge status={caseData.status} size="md" />
                                        </div>
                                    </Field>
                                    <div className="grid grid-cols-2 gap-4">
                                        <Field label="Priority">
                                            <PriorityBadge priority={caseData.priority} />
                                        </Field>
                                        {canEdit && caseData.status !== 'closed' && (
                                            <Field label="Quick Action">
                                                <button
                                                    onClick={() => setShowCloseConfirm(true)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                                                >
                                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                    Close Case
                                                </button>
                                            </Field>
                                        )}
                                    </div>
                                </div>
                            </Section>

                            {/* Assignment Section */}
                            <Section title="Assignment">
                                <Field label="Assigned To">
                                    {caseData.assignedTo ? (
                                        <div className="flex items-center gap-3 mt-1">
                                            <Avatar email={caseData.assignedTo} size="md" showName />
                                        </div>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-amber-600">
                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            Unassigned
                                        </span>
                                    )}
                                </Field>
                            </Section>
                        </div>
                    )}
                </div>
            </div>

            {/* Close Case Confirmation Dialog */}
            <ConfirmDialog
                isOpen={showCloseConfirm}
                title="Close this case?"
                message="This will mark the case as closed. You can reopen it later if needed."
                confirmLabel="Close Case"
                cancelLabel="Cancel"
                variant="warning"
                reasonRequired={true}
                reasonPlaceholder="Please state why this case is being closed..."
                onConfirm={async (reason) => {
                    if (!id || !caseData) return;
                    setSaving(true);
                    try {
                        const docRef = doc(db, 'cases', id);
                        await updateDoc(docRef, {
                            status: 'closed',
                            updatedAt: new Date().toISOString()
                        });

                        // Log closure
                        await ActivityService.logActivity(id, {
                            action: 'status_changed',
                            userId: userProfile?.uid || 'system',
                            actorId: userProfile?.uid || 'system',
                            actorEmail: userProfile?.email || 'system',
                            actorName: userProfile?.name || 'System',
                            actorRole: userProfile?.role || 'system',
                            caseTitle: caseData.title,
                            details: {
                                field: 'status',
                                before: caseData.status,
                                after: 'closed',
                                reason: reason || 'User closed via quick action',
                            }
                        });

                        // Notifications
                        await notifyStatusChange(
                            id,
                            caseData.title,
                            caseData.assignedTo,
                            'closed',
                            userProfile
                        );

                        setCaseData({ ...caseData, status: 'closed' });
                        setShowCloseConfirm(false);
                        setSaveSuccess(true);
                        setTimeout(() => setSaveSuccess(false), 3000);
                    } catch (e: any) {
                        setSaveError(e.message || 'Failed to close case');
                    }
                    setSaving(false);
                }}
                onCancel={() => setShowCloseConfirm(false)}
                loading={saving}
            />

            {/* Save Changes Confirmation Dialog */}
            <ConfirmDialog
                isOpen={pendingSave}
                title="Review Changes"
                message="You are making changes to critical fields (Status or Assignment). Please provide a reason for these changes."
                confirmLabel="Save Changes"
                cancelLabel="Cancel"
                variant="info"
                reasonRequired={true}
                reasonPlaceholder="Reason for status/assignment change..."
                onConfirm={(reason) => processUpdate(reason)}
                onCancel={() => setPendingSave(false)}
                loading={saving}
            />

            {/* Activity History */}
            <Section title="Activity History">
                <div className="bg-white rounded-lg border border-slate-200 p-6">
                    <ActivityTimeline caseId={id || ''} />
                </div>
            </Section>
        </div>
    );
}
