import { useEffect, useRef, useState } from 'react';
import Button from './Button';

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    onConfirm: (reason?: string) => void;
    onCancel: () => void;
    loading?: boolean;
    reasonRequired?: boolean;
    reasonPlaceholder?: string;
}

const variantConfig = {
    danger: {
        icon: (
            <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        ),
        iconBg: 'bg-red-100',
        buttonVariant: 'danger' as const,
    },
    warning: {
        icon: (
            <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        iconBg: 'bg-amber-100',
        buttonVariant: 'primary' as const,
    },
    info: {
        icon: (
            <svg className="h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        iconBg: 'bg-primary-100',
        buttonVariant: 'primary' as const,
    },
};

export default function ConfirmDialog({
    isOpen,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    onConfirm,
    onCancel,
    loading = false,
    reasonRequired = false,
    reasonPlaceholder = 'Please provide a reason...'
}: ConfirmDialogProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const [reason, setReason] = useState('');
    const config = variantConfig[variant];

    // Reset reason when dialog opens
    useEffect(() => {
        if (isOpen) {
            setReason('');
        }
    }, [isOpen]);

    // Handle escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen && !loading) {
                onCancel();
            }
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, loading, onCancel]);

    // Focus trap and body scroll lock
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            dialogRef.current?.focus();
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const handleConfirm = () => {
        if (reasonRequired && !reason.trim()) return;
        onConfirm(reason);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-slate-900/50 transition-opacity animate-fade-in"
                onClick={loading ? undefined : onCancel}
                aria-hidden="true"
            />

            {/* Dialog */}
            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    ref={dialogRef}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="dialog-title"
                    tabIndex={-1}
                    className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-fade-in focus:outline-none"
                >
                    <div className="flex items-start gap-4">
                        <div className={`flex-shrink-0 p-2 rounded-full ${config.iconBg}`}>
                            {config.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 id="dialog-title" className="text-lg font-semibold text-slate-900">
                                {title}
                            </h3>
                            <p className="mt-2 text-sm text-slate-600">
                                {message}
                            </p>
                        </div>
                    </div>

                    {reasonRequired && (
                        <div className="mt-4">
                            <label htmlFor="reason" className="block text-sm font-medium text-slate-700">
                                Reason <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="reason"
                                rows={2}
                                className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm p-2 border"
                                placeholder={reasonPlaceholder}
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </div>
                    )}

                    <div className="mt-6 flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            onClick={onCancel}
                            disabled={loading}
                        >
                            {cancelLabel}
                        </Button>
                        <Button
                            variant={config.buttonVariant}
                            onClick={handleConfirm}
                            loading={loading}
                            disabled={reasonRequired && !reason.trim()}
                        >
                            {confirmLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
