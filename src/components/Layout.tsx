import React from 'react';
import Navbar from './Navbar';

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <div className="min-h-screen bg-slate-50">
            {/* Skip link for keyboard navigation */}
            <a
                href="#main-content"
                className="skip-link"
            >
                Skip to main content
            </a>
            <Navbar />
            <main
                id="main-content"
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6"
                tabIndex={-1}
            >
                {children}
            </main>
        </div>
    );
}
