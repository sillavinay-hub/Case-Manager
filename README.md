# Case Manager App

A web application for managing cases, built with React, Vite, Tailwind CSS, and Firestore.

## Setup

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Firebase Setup**:
    - Create a project in [Firebase Console](https://console.firebase.google.com/).
    - Enable **Authentication** (Email/Password).
    - Enable **Firestore** (Create Database -> Start in production mode).
    - Copy your web app configuration from Project Settings.

3.  **Environment Variables**:
    - Open `.env` file in the root directory.
    - Paste your Firebase configuration keys (API Key, Project ID, etc.).

4.  **Run Locally**:
    ```bash
    npm run dev
    ```

## Import Data

To import cases from a CSV file:

1.  Navigate to `scripts/` directory: `cd scripts`.
2.  Install dependencies: `npm install`.
3.  Download `serviceAccountKey.json` from Firebase Console -> Project Settings -> Service Accounts, and place it in the `scripts/` folder.
4.  Place your `cases.csv` file in the `scripts/` folder.
    - **CSV Headers**: `caseId`, `title`, `description`, `status`, `priority`, `assignedTo`.
5.  Run the script: `node import_cases.js`.

## Roles

To assign roles (admin, manager, staff):
- Initial setup: Manually create a document in `users` collection in Firestore with ID = User UID.
- Field: `role: "admin"` (or manager, staff).

## Features

- **Login**: Email/Password auth.
- **Case List**: View, Filter (Status), Search (Client-side), Pagination.
- **Case Detail**: View details, Edit (if authorized).
- **New Case**: Create new cases.
- **Security**: Protected routes requiring login.
