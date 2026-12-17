import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute: Membungkus halaman yang memerlukan autentikasi.
 * - Jika belum login -> redirect ke /login
 * - Jika role tidak sesuai (misal: bukan admin) -> redirect ke /
 */
export default function ProtectedRoute({ children, role, allow }) {
    const auth = useAuth();
    const { user, loading } = auth;

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2" style={{ borderColor: 'var(--color-primary)' }}></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allow && !allow(user, auth)) {
        return <Navigate to="/" replace />;
    }

    if (role) {
        const allowedRoles = Array.isArray(role) ? role : [role];
        const hasAccess =
            allowedRoles.includes(user.role) ||
            (user.role === 'super_admin' && allowedRoles.includes('admin'));

        if (!hasAccess) {
            return <Navigate to="/" replace />;
        }
    }

    return children;
}
