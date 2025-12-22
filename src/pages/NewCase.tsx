import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { addDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui';

// Helper component for user dropdown
const UsersDropdown = ({ value, onChange }: { value: string; onChange: (val: string) => void }) => {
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
            disabled={loading}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-slate-100"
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

export default function NewCase() {
    const navigate = useNavigate();
    const { userProfile } = useAuth();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        caseId: '',
        title: '',
        description: '',
        status: 'open',
        priority: 'medium',
        assignedTo: ''
    });

    const isAdminOrManager = ['admin', 'manager'].includes(userProfile?.role || '');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            let finalAssignedTo = formData.assignedTo;

            if (!isAdminOrManager && userProfile?.email) {
                finalAssignedTo = userProfile.email;
            }

            await addDoc(collection(db, 'cases'), {
                ...formData,
                assignedTo: finalAssignedTo,
                tags: [],
                createdBy: userProfile?.email || 'system',
                createdAt: new Date(),
                updatedAt: new Date()
            });
            navigate('/cases');
        } catch (e: any) {
            console.error("Error creating case:", e);
            setError(e.message || 'Failed to create case');
        }
        setLoading(false);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Back button */}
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

            {/* Error notification */}
            {error && (
                <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium">{error}</span>
                    <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            )}

            {/* Main form card */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                    <h1 className="text-xl font-semibold text-slate-900">Create New Case</h1>
                    <p className="mt-1 text-sm text-slate-500">Fill in the details below to create a new case.</p>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Case Details Section */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2">
                            Case Details
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Case ID <span className="text-red-500">*</span>
                                </label>
                                <input
                                    required
                                    name="caseId"
                                    value={formData.caseId}
                                    onChange={handleChange}
                                    placeholder="e.g. CASE-001"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Title <span className="text-red-500">*</span>
                                </label>
                                <input
                                    required
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Brief case title"
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows={4}
                                placeholder="Detailed description of the case..."
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                        </div>
                    </div>

                    {/* Status & Priority Section */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2">
                            Status & Priority
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Initial Status</label>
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
                    </div>

                    {/* Assignment Section */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2">
                            Assignment
                        </h3>
                        {isAdminOrManager ? (
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Assign To</label>
                                <UsersDropdown
                                    value={formData.assignedTo}
                                    onChange={(email) => setFormData({ ...formData, assignedTo: email })}
                                />
                                <p className="mt-1.5 text-xs text-slate-500">
                                    Select a staff member to assign this case to, or leave unassigned.
                                </p>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg text-slate-600 text-sm">
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                This case will be automatically assigned to you ({userProfile?.email})
                            </div>
                        )}
                    </div>

                    {/* Form actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                        <Button variant="secondary" type="button" onClick={() => navigate('/cases')} disabled={loading}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit" loading={loading}>
                            {loading ? 'Creating...' : 'Create Case'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
