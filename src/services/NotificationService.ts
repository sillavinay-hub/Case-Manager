import { collection, addDoc, query, where, orderBy, limit, getDocs, updateDoc, doc, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface Notification {
    id: string;
    userId: string;
    type: 'assignment' | 'status_change' | 'mention';
    caseId: string;
    caseTitle: string;
    message: string;
    read: boolean;
    timestamp: Timestamp | Date;
    link: string;
}

export const NotificationService = {
    /**
     * Create a notification for a user
     */
    notifyUser: async (userId: string, notification: Omit<Notification, 'id' | 'userId' | 'timestamp' | 'read'>) => {
        try {
            if (!userId) return;
            const notificationsRef = collection(db, 'users', userId, 'notifications');
            await addDoc(notificationsRef, {
                ...notification,
                userId,
                read: false,
                timestamp: new Date()
            });
        } catch (error) {
            console.error("Error creating notification:", error);
        }
    },

    /**
     * Subscribe to unread notifications for a user
     */
    subscribeToNotifications: (userId: string, callback: (notifications: Notification[]) => void) => {
        if (!userId) return () => { };

        const notificationsRef = collection(db, 'users', userId, 'notifications');
        // Get unread or recent read ones (e.g. last 20 total)
        const q = query(
            notificationsRef,
            orderBy('timestamp', 'desc'),
            limit(20)
        );

        return onSnapshot(q, (snapshot) => {
            const items = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Notification[];
            callback(items);
        });
    },

    /**
     * Mark a notification as read
     */
    markAsRead: async (userId: string, notificationId: string) => {
        try {
            const notifRef = doc(db, 'users', userId, 'notifications', notificationId);
            await updateDoc(notifRef, { read: true });
        } catch (error) {
            console.error("Error marking notification as read:", error);
        }
    },

    /**
     * Mark all visible notifications as read
     */
    markAllAsRead: async (userId: string, notificationIds: string[]) => {
        try {
            const batchPromises = notificationIds.map(id =>
                updateDoc(doc(db, 'users', userId, 'notifications', id), { read: true })
            );
            await Promise.all(batchPromises);
        } catch (error) {
            console.error("Error marking all as read:", error);
        }
    }
};
