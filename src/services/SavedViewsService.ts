import { collection, addDoc, deleteDoc, doc, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { SavedView } from '../types';

export const SavedViewsService = {
    async getData(userId: string): Promise<SavedView[]> {
        try {
            const q = query(
                collection(db, 'saved_views'),
                where('userId', '==', userId)
            );
            const snapshot = await getDocs(q);
            const views = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavedView));

            // Client-side sort to avoid index requirement
            return views.sort((a, b) => {
                const dateA = new Date(a.createdAt || 0).getTime();
                const dateB = new Date(b.createdAt || 0).getTime();
                return dateB - dateA;
            });
        } catch (error) {
            console.error("Error fetching saved views:", error);
            return [];
        }
    },

    async saveView(userId: string, name: string, filters: SavedView['filters']) {
        try {
            await addDoc(collection(db, 'saved_views'), {
                userId,
                name,
                filters,
                createdAt: new Date().toISOString()
            });
        } catch (error) {
            console.error("Error saving view:", error);
            throw error;
        }
    },

    async deleteView(viewId: string) {
        try {
            await deleteDoc(doc(db, 'saved_views', viewId));
        } catch (error) {
            console.error("Error deleting view:", error);
            throw error;
        }
    }
};
