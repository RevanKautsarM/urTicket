export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

export function assetUrl(path) {
    if (!path) return null;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
        return path;
    }
    const cleanPath = path.replace(/^\/+/, '');
    if (cleanPath.startsWith('storage/')) {
        return `${BACKEND_URL}/${cleanPath}`;
    }
    return `${BACKEND_URL}/storage/${cleanPath}`;
}
