interface AvatarProps {
    name?: string;
    email?: string;
    size?: 'sm' | 'md' | 'lg';
    showName?: boolean;
}

function getInitials(name?: string, email?: string): string {
    if (name) {
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    }
    if (email) {
        return email.slice(0, 2).toUpperCase();
    }
    return '??';
}

function getColorFromString(str: string): string {
    const colors = [
        'bg-blue-500',
        'bg-emerald-500',
        'bg-amber-500',
        'bg-purple-500',
        'bg-pink-500',
        'bg-cyan-500',
        'bg-indigo-500',
        'bg-rose-500',
    ];

    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

export default function Avatar({ name, email, size = 'md', showName = false }: AvatarProps) {
    const initials = getInitials(name, email);
    const colorClass = getColorFromString(name || email || '');

    const sizeClasses = {
        sm: 'h-6 w-6 text-xs',
        md: 'h-8 w-8 text-sm',
        lg: 'h-10 w-10 text-base',
    };

    const displayName = name || email || '';
    const truncatedName = displayName.length > 20 ? displayName.slice(0, 20) + '...' : displayName;

    return (
        <div className="flex items-center gap-2 min-w-0">
            <span
                className={`inline-flex items-center justify-center rounded-full text-white font-medium flex-shrink-0 ${colorClass} ${sizeClasses[size]}`}
                title={displayName}
                role="img"
                aria-label={`Avatar for ${displayName}`}
            >
                {initials}
            </span>
            {showName && displayName && (
                <span
                    className="text-sm text-slate-700 truncate"
                    title={displayName}
                >
                    {truncatedName}
                </span>
            )}
        </div>
    );
}
