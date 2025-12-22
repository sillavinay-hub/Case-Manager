interface FilterChipProps {
    label: string;
    value: string;
    onRemove: () => void;
}

export default function FilterChip({ label, value, onRemove }: FilterChipProps) {
    return (
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 text-xs font-medium rounded-md ring-1 ring-inset ring-primary-200 transition-all hover:bg-primary-100">
            <span className="text-primary-500">{label}:</span>
            <span>{value}</span>
            <button
                onClick={onRemove}
                className="ml-0.5 p-0.5 rounded hover:bg-primary-200 transition-colors focus:outline-none focus:ring-1 focus:ring-primary-400"
                aria-label={`Remove ${label} filter`}
            >
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </span>
    );
}
