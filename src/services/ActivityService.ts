import { collection, addDoc, query, orderBy, limit, getDocs, Timestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { ActivityLog } from '../types';

export const ActivityService = {
    /**
     * Log an activity for a specific case
     */
    logActivity: async (caseId: string, activity: Omit<ActivityLog, 'id' | 'timestamp' | 'caseId'>) => {
        try {
            const timestamp = new Date().toISOString();

            // 1. Log to Case Subcollection
            const activitiesRef = collection(db, 'cases', caseId, 'activity');
            await addDoc(activitiesRef, {
                ...activity,
                timestamp
            });

            // 2. Log to Global Activity Collection (for Dashboard)
            // Ensure we have essential display fields
            const globalRef = collection(db, 'activity_logs');
            await addDoc(globalRef, {
                ...activity,
                caseId,
                timestamp,
                // These are usually passed in 'activity' but let's be explicit if needed or trust the caller
                userId: activity.actorEmail || 'system' // Backward compatibility for userId field if used
            });

        } catch (error) {
            console.error("Error logging activity:", error);
            // Sentry or other error reporting here
        }
    },

    async getRecentLogs(limitCount = 10): Promise<ActivityLog[]> {
        try {
            const q = query(
                collection(db, 'activity_logs'),
                orderBy('timestamp', 'desc'),
                limit(limitCount)
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityLog));
        } catch (error) {
            console.error("Error fetching recent logs:", error);
            return [];
        }
    },

    /**
     * Subscribe to activity logs for a case (Real-time)
     */
    subscribeToActivity: (caseId: string, callback: (logs: ActivityLog[]) => void) => {
        const activitiesRef = collection(db, 'cases', caseId, 'activity');
        const q = query(activitiesRef, orderBy('timestamp', 'desc'), limit(50));

        return onSnapshot(q, (snapshot) => {
            const logs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as ActivityLog[];
            callback(logs);
        });
    },

    /**
     * Fetch activities once
     */
    getActivities: async (caseId: string) => {
        const activitiesRef = collection(db, 'cases', caseId, 'activity');
        const q = query(activitiesRef, orderBy('timestamp', 'desc'), limit(50));
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ActivityLog[];
    }
};
