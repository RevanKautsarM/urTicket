import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LayoutDashboard, Calendar, ScanLine, Ticket, LogOut, LogIn, Menu, X, Sun, Moon, Users, User } from 'lucide-react';
import { useState } from 'react';
import ChatbotWidget from '../components/ChatbotWidget';

const adminNavItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/events', label: 'Manajemen Event', icon: Calendar },
    { to: '/admin/users', label: 'Manajemen Pengguna', icon: Users },
];

const organizerNavItems = [
    { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/organizer/checkin', label: 'Check-in Scan QR', icon: ScanLine },
];

const userNavItems = [
    { to: '/', label: 'Jelajahi Event', icon: Calendar },
    { to: '/dashboard', label: 'Tiket Saya', icon: Ticket },
];

const guestNavItems = [
    { to: '/', label: 'Jelajahi Event', icon: Calendar },
];

export default function AppLayout() {
    const { user, logout, loading } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const isAdmin = user?.role === 'admin';
    const isOrganizer = user?.role === 'organizer';
    const navItems = isAdmin ? adminNavItems : isOrganizer ? organizerNavItems : user ? userNavItems : guestNavItems;
    const isLight = theme === 'light';

    return (
        <div className="min-h-screen flex flex-col relative" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            <nav className="backdrop-blur-lg border-b sticky top-0 z-50 transition-colors"
                style={{ backgroundColor: 'var(--bg-surface-80)', borderColor: 'var(--border-soft)' }}>
                <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link to={isAdmin ? '/admin/dashboard' : isOrganizer ? '/organizer/dashboard' : '/'} className="text-xl font-bold tracking-tight shrink-0" style={{ color: 'var(--text-primary)' }}>
                            ur<span className="text-purple-400">Ticket</span>
                            {isAdmin && (
                                <span className="ml-2 text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full tracking-widest uppercase">Admin</span>
                            )}
                            {isOrganizer && (
                                <span className="ml-2 text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full tracking-widest uppercase">Organizer</span>
                            )}
                        </Link>

                        <div className="hidden md:flex items-center gap-1">
                            {navItems.map(({ to, label, icon: Icon }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    end={to === '/' || to === '/admin/dashboard'}
                                    className={({ isActive }) =>
                                        `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${isActive ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30' : ''}`
                                    }
                                    style={({ isActive }) => isActive ? {} : { color: 'var(--text-secondary)' }}
                                >
                                    <Icon size={15} />
                                    {label}
                                </NavLink>
                            ))}
                        </div>

                        <div className="flex items-center gap-2">
                            {!loading && (
                                user ? (
                                    <Link to="/profile" className="hidden sm:flex items-center gap-2.5 hover:opacity-80 transition-opacity p-1.5 rounded-xl border border-transparent hover:border-gray-500/20">
                                        {user?.avatar ? (
                                            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover ring-2 ring-purple-500/30" />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white text-sm font-bold">
                                                {user?.name?.charAt(0).toUpperCase()}
                                            </div>
                                        )}
                                        <span className="text-sm max-w-[120px] truncate" style={{ color: 'var(--text-secondary)' }}>{user?.name}</span>
                                    </Link>
                                ) : (
                                    <Link to="/login" className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-all">
                                        <LogIn size={15} />
                                        Masuk
                                    </Link>
                                )
                            )}

                            <button
                                className="md:hidden p-2 rounded-lg transition-colors"
                                style={{ color: 'var(--text-secondary)' }}
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            >
                                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>
                        </div>
                    </div>
                </div>

                {mobileMenuOpen && (
                    <div className="md:hidden border-t px-4 py-3 space-y-1" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
                        {navItems.map(({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={to === '/' || to === '/admin/dashboard'}
                                onClick={() => setMobileMenuOpen(false)}
                                className={({ isActive }) =>
                                    `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all w-full ${isActive ? 'bg-purple-600/20 text-purple-400' : ''}`
                                }
                                style={({ isActive }) => isActive ? {} : { color: 'var(--text-secondary)' }}
                            >
                                <Icon size={16} />
                                {label}
                            </NavLink>
                        ))}
                        {!user && (
                            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-purple-400 w-full">
                                <LogIn size={16} /> Masuk
                            </Link>
                        )}
                    </div>
                )}
            </nav>

            <main className="flex-1 max-w-screen-xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Outlet />
            </main>

            {!isAdmin && !isOrganizer && <ChatbotWidget />}

            <footer className="border-t py-6 text-center text-sm transition-colors" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                � {new Date().getFullYear()} urTicket. All rights reserved.
            </footer>
        </div>
    );
}

