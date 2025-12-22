import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import type { UserProfile, Role } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { RoleBadge, Avatar, LoadingOverlay, Tooltip } from '../../components/ui';

export default function UserList() {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const { userProfile } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (userProfile && userProfile.role !== 'admin') {
            navigate('/cases');
        }
    }, [userProfile, navigate]);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, 'users'));
                const fetchedUsers = querySnapshot.docs.map(doc => doc.data() as UserProfile);
                setUsers(fetchedUsers);
            } catch (error) {
                console.error("Error fetching users:", error);
            }
            setLoading(false);
        };

        if (userProfile?.role === 'admin') {
            fetchUsers();
        }
    }, [userProfile]);

    const handleRoleChange = async (uid: string, newRole: Role) => {
        setUpdating(uid);
        try {
            const userRef = doc(db, 'users', uid);
            await updateDoc(userRef, { role: newRole });
            setUsers(users.map(u => u.uid === uid ? { ...u, role: newRole } : u));
            setSuccess(uid);
            setTimeout(() => setSuccess(null), 2000);
        } catch (error) {
            console.error("Error updating role:", error);
            alert("Failed to update role. Check console/permissions.");
        }
        setUpdating(null);
    };

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto">
                <LoadingOverlay message="Loading users..." />
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-semibold text-slate-900">User Management</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Manage user roles and permissions across the system
                </p>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead>
                            <tr className="bg-slate-50">
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    User
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    Email
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    Current Role
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                                    Change Role
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {users.map((user) => {
                                const isCurrentUser = user.uid === userProfile?.uid;
                                const isUpdating = updating === user.uid;
                                const showSuccess = success === user.uid;

                                return (
                                    <tr
                                        key={user.uid}
                                        className={`hover:bg-slate-50 transition-colors ${isCurrentUser ? 'bg-primary-50/50' : ''}`}
                                    >
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="flex items-center gap-3">
                                                <Avatar name={user.name} email={user.email} size="md" />
                                                <div>
                                                    <p className="text-sm font-medium text-slate-900">
                                                        {user.name || 'Unnamed User'}
                                                    </p>
                                                    {isCurrentUser && (
                                                        <span className="text-xs text-primary-600">(You)</span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className="text-sm text-slate-600">{user.email}</span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <RoleBadge role={user.role} size="sm" />
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <Tooltip
                                                    content={isCurrentUser ? "You cannot change your own role" : ""}
                                                    disabled={!isCurrentUser}
                                                >
                                                    <select
                                                        value={user.role}
                                                        onChange={(e) => handleRoleChange(user.uid, e.target.value as Role)}
                                                        disabled={isCurrentUser || isUpdating}
                                                        className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                                    >
                                                        <option value="admin">Admin</option>
                                                        <option value="manager">Manager</option>
                                                        <option value="staff">Staff</option>
                                                        <option value="viewer">Viewer</option>
                                                    </select>
                                                </Tooltip>
                                                {isUpdating && (
                                                    <svg className="animate-spin h-4 w-4 text-primary-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                                    </svg>
                                                )}
                                                {showSuccess && (
                                                    <svg className="h-4 w-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Table footer */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200">
                    <p className="text-sm text-slate-500">
                        <span className="font-medium">{users.length}</span> user{users.length !== 1 ? 's' : ''} total
                    </p>
                </div>
            </div>

            {/* Role descriptions */}
            <div className="bg-white rounded-lg border border-slate-200 p-6">
                <h2 className="text-sm font-medium text-slate-900 mb-4">Role Permissions</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-3 bg-purple-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <RoleBadge role="admin" />
                        </div>
                        <p className="text-xs text-slate-600">Full access. Can manage users and all cases.</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <RoleBadge role="manager" />
                        </div>
                        <p className="text-xs text-slate-600">Can view/edit all cases and assign to staff.</p>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <RoleBadge role="staff" />
                        </div>
                        <p className="text-xs text-slate-600">Can view/edit only cases assigned to them.</p>
                    </div>
                    <div className="p-3 bg-slate-100 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <RoleBadge role="viewer" />
                        </div>
                        <p className="text-xs text-slate-600">Read-only access to assigned cases only.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
