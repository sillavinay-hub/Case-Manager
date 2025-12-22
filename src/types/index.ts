export type Role = 'admin' | 'manager' | 'staff' | 'viewer';

export interface UserProfile {
    uid: string;
    email: string;
    name: string;
    role: Role;
}

export interface Case {
    id: string;
    caseId: string;
    title: string;
    description: string;
    status: 'open' | 'in_progress' | 'closed' | 'on_hold';
    priority: 'low' | 'medium' | 'high';
    assignedTo?: string;
    pinnedBy?: string[];
    tags: string[];
    createdAt: any;
    updatedAt: any;
}

export interface SavedView {
    id: string;
    name: string;
    userId: string;
    filters: {
        status?: string;
        priority?: string;
        searchTerm?: string;
    };
    createdAt: string;
}

export interface ActivityLog {
    id: string;
    caseId: string;
    userId: string;
    action: string;
    details: any;
    timestamp: string;
    // Enhanced fields for dashboard
    actorId?: string;
    actorName?: string;
    actorEmail?: string;
    actorRole?: string;
    caseTitle?: string;
}
