import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * GuestLayout: Layout untuk halaman publik (ketika user BELUM login).
 * Jika user sudah login, redirect ke dashboard sesuai role.
 */
export default function GuestLayout({ children }) {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            </div>
        );
    }

    // Jika sudah login, redirect ke dashboard
    if (user) {
        if (user.role === 'admin') {
            navigate('/admin/dashboard', { replace: true });
        } else {
            navigate('/dashboard', { replace: true });
        }
        return null;
    }

    return <>{children}</>;
}
