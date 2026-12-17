import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * GuestLayout: Layout untuk halaman publik (ketika user BELUM login).
 * Jika user sudah login, redirect ke dashboard sesuai role.
 */
export default function GuestLayout({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: 'var(--bg-base)' }}>
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-t-transparent" style={{ borderColor: 'var(--border-soft)', borderTopColor: 'var(--color-primary)' }}></div>
            </div>
        );
    }

    // Jika sudah login, redirect ke dashboard
    if (user) {
        if (user.role === 'admin' || user.role === 'super_admin') {
            return <Navigate to="/admin/dashboard" replace />;
        }
        if (user.role === 'organizer') {
            return <Navigate to="/organizer/dashboard" replace />;
        }
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
}
