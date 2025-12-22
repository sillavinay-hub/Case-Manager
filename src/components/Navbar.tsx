import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { RoleBadge, Avatar } from './ui';

import { NotificationBell } from './NotificationBell';

export default function Navbar() {
    const { userProfile } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error("Error logging out:", error);
        }
    };

    const isActive = (path: string) => location.pathname.startsWith(path);

    const navLinkClasses = (path: string) =>
        `px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive(path)
            ? 'bg-primary-50 text-primary-700'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
        }`;

    return (
        <nav className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    {/* Left side - Logo and navigation */}
                    <div className="flex items-center gap-8">
                        <Link to="/cases" className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center">
                                <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <span className="text-lg font-semibold text-slate-900">Case Manager</span>
                        </Link>

                        {/* Navigation links */}
                        <div className="hidden sm:flex items-center gap-1">
                            <Link to="/cases" className={navLinkClasses('/cases')}>
                                Cases
                            </Link>
                            {userProfile?.role === 'admin' && (
                                <Link to="/admin/users" className={navLinkClasses('/admin')}>
                                    Users
                                </Link>
                            )}
                        </div>
                    </div>

                    {/* Right side - User info and logout */}
                    <div className="flex items-center gap-4">
                        <NotificationBell />
                        {userProfile && (
                            <div className="flex items-center gap-3">
                                <div className="hidden sm:flex flex-col items-end">
                                    <span className="text-sm font-medium text-slate-900">
                                        {userProfile.name}
                                    </span>
                                    <RoleBadge role={userProfile.role} size="sm" />
                                </div>
                                <div className="sm:hidden">
                                    <Avatar name={userProfile.name} email={userProfile.email} size="md" />
                                </div>
                                <div className="hidden sm:block h-8 w-px bg-slate-200" />
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 px-3 py-2 rounded-md text-sm font-medium hover:bg-slate-100 transition-colors"
                        >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span className="hidden sm:inline">Sign Out</span>
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
}
