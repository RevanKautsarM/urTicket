import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
    LayoutDashboard, Calendar, Users, User, LogOut, Menu, X, Sun, Moon, ShieldCheck
} from 'lucide-react';

const ADMIN_MENU = [
    { to: '/admin/dashboard', label: 'Overview & Analytics', icon: LayoutDashboard },
    { to: '/admin/events', label: 'Event Management', icon: Calendar },
    { to: '/admin/users', label: 'User & Organizer', icon: Users },
    { to: '/profile', label: 'Admin Profile', icon: User },
];

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const currentItem = ADMIN_MENU.find(m => location.pathname.startsWith(m.to)) || ADMIN_MENU[0];

    return (
        <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-64 border-r flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}
            >
                <div>
                    {/* Brand */}
                    <div className="h-16 px-5 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-soft)' }}>
                        <Link to="/admin/dashboard" className="flex items-center gap-2 font-bold text-xl tracking-tight">
                            <span>ur<span style={{ color: 'var(--color-primary)' }}>Ticket</span></span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
                                Admin
                            </span>
                        </Link>
                        <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 rounded-lg" style={{ color: 'var(--text-secondary)' }}>
                            <X size={18} />
                        </button>
                    </div>

                    {/* Menu */}
                    <nav className="p-3 space-y-1">
                        {ADMIN_MENU.map(item => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.to || (item.to !== '/admin/dashboard' && location.pathname.startsWith(item.to));
                            return (
                                <Link
                                    key={item.to}
                                    to={item.to}
                                    onClick={() => setSidebarOpen(false)}
                                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors"
                                    style={{
                                        backgroundColor: isActive ? 'var(--color-primary-light)' : 'transparent',
                                        color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                                        fontWeight: isActive ? 600 : 500,
                                    }}
                                >
                                    <Icon size={18} />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Bottom User & Logout */}
                <div className="p-4 border-t space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0"
                            style={{ backgroundColor: 'var(--color-primary)' }}>
                            <ShieldCheck size={16} />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                            <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-red-500 border hover:bg-red-500/10 cursor-pointer"
                        style={{ borderColor: 'var(--border-color)' }}
                    >
                        <LogOut size={14} />
                        <span>Keluar</span>
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Topbar */}
                <header className="h-16 px-4 sm:px-6 border-b flex items-center justify-between sticky top-0 z-30 backdrop-blur-md"
                    style={{ backgroundColor: 'var(--bg-surface-80)', borderColor: 'var(--border-soft)' }}>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-xl border"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        >
                            <Menu size={18} />
                        </button>
                        <h1 className="text-base sm:text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                            {currentItem.label}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-xl border cursor-pointer"
                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                            title="Ganti Tema"
                        >
                            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
