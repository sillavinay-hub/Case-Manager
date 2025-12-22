import { useEffect, useRef, useState } from 'react';
import Button from './Button';

interface PromptDialogProps {
    isOpen: boolean;
    title: string;
    message: string;
    value?: string;
    placeholder?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: (value: string) => void;
    onCancel: () => void;
    loading?: boolean;
}

export default function PromptDialog({
    isOpen,
    title,
    message,
    value = '',
    placeholder = '',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    onConfirm,
    onCancel,
    loading = false,
}: PromptDialogProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const [inputValue, setInputValue] = useState(value);

    useEffect(() => {
        if (isOpen) {
            setInputValue(value);
            document.body.style.overflow = 'hidden';
            // Slight delay to focus input
            setTimeout(() => {
                const input = dialogRef.current?.querySelector('input');
                input?.focus();
            }, 50);
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen, value]);

    const handleConfirm = () => {
        if (!inputValue.trim()) return;
        onConfirm(inputValue);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div
                className="fixed inset-0 bg-slate-900/50 transition-opacity animate-fade-in"
                onClick={loading ? undefined : onCancel}
                aria-hidden="true"
            />
            <div className="flex min-h-full items-center justify-center p-4">
                <div
                    ref={dialogRef}
                    className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 animate-fade-in focus:outline-none"
                    role="dialog"
                    aria-modal="true"
                >
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
                    <p className="text-sm text-slate-600 mb-4">{message}</p>

                    <input
                        type="text"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 mb-6"
                        placeholder={placeholder}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleConfirm();
                            if (e.key === 'Escape') onCancel();
                        }}
                    />

                    <div className="flex justify-end gap-3">
                        <Button variant="secondary" onClick={onCancel} disabled={loading}>
                            {cancelLabel}
                        </Button>
                        <Button variant="primary" onClick={handleConfirm} loading={loading} disabled={!inputValue.trim()}>
                            {confirmLabel}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
