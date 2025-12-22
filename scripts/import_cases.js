const admin = require('firebase-admin');
const csv = require('csv-parser');
const fs = require('fs');

// Initialize Firebase Admin
// You must download serviceAccountKey.json from Firebase Console -> Project Settings -> Service Accounts
try {
    const serviceAccount = require('./serviceAccountKey.json');
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} catch (e) {
    console.error("Error: serviceAccountKey.json not found. Please download it from Firebase Console and place it in this directory.");
    process.exit(1);
}

const db = admin.firestore();

const importData = async () => {
    const results = [];
    const csvFile = 'cases.csv';

    if (!fs.existsSync(csvFile)) {
        console.error(`Error: ${csvFile} not found.`);
        process.exit(1);
    }

    fs.createReadStream(csvFile)
        .pipe(csv())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
            let count = 0;
            console.log(`Found ${results.length} rows. Starting import...`);

            const batch = db.batch();
            let batchCount = 0;

            for (const row of results) {
                // Adjust field mapping as needed based on your CSV headers
                if (!row.caseId) {
                    console.warn('Skipping row without caseId');
                    continue;
                }

                // Using caseId as the document ID for easy lookup
                const docRef = db.collection('cases').doc(row.caseId);

                // Basic data sanitization
                const caseData = {
                    caseId: row.caseId,
                    title: row.title || 'Untitled Case',
                    description: row.description || '',
                    status: (row.status || 'open').toLowerCase().replace(' ', '_'),
                    priority: (row.priority || 'medium').toLowerCase(),
                    assignedTo: row.assignedTo || '',
                    tags: row.tags ? row.tags.split(',').map(t => t.trim()) : [],
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                };

                batch.set(docRef, caseData, { merge: true });
                batchCount++;
                count++;

                // Commit batches of 500 (Firestore limit)
                if (batchCount >= 500) {
                    await batch.commit();
                    console.log(`Committed batch of 500...`);
                    batchCount = 0;
                }
            }

            if (batchCount > 0) {
                await batch.commit();
            }

            console.log(`Successfully imported ${count} cases.`);
        });
};

importData().catch(console.error);
