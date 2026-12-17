import { useState, useEffect } from 'react';
import { assetUrl } from '../utils/url';

export default function Avatar({ src, name = 'User', size = 'md', className = '' }) {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    const sizeClasses = {
        sm: 'w-7 h-7 text-xs',
        md: 'w-9 h-9 text-xs',
        lg: 'w-12 h-12 text-sm',
        xl: 'w-16 h-16 text-lg',
    };

    const initials = (name || 'U')
        .split(' ')
        .filter(Boolean)
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const resolvedSrc = assetUrl(src);

    return (
        <div
            className={`rounded-full overflow-hidden flex items-center justify-center font-bold shrink-0 ${sizeClasses[size] || sizeClasses.md} ${className}`}
            style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}
        >
            {resolvedSrc && !failed ? (
                <img
                    src={resolvedSrc}
                    alt={name}
                    onError={() => setFailed(true)}
                    className="w-full h-full object-cover"
                />
            ) : (
                <span>{initials}</span>
            )}
        </div>
    );
}
