import { Link, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LayoutDashboard, Calendar, ScanLine, Ticket, LogIn, Menu, X, Search, Grid, Music, Mic2, Users, Star, Music4 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import Avatar from '../components/Avatar';
import ChatbotWidget from '../components/ChatbotWidget';

const CATEGORIES = [
    { name: 'Konser Pop', icon: Music },
    { name: 'Konser Rock', icon: Music4 },
    { name: 'K-Pop', icon: Star },
    { name: 'Klasik', icon: Mic2 },
    { name: 'Festival Musik', icon: Users },
];

export default function AppLayout() {
    const { user, hasActiveScanner, pendingScannerCount, scannerAssignments } = useAuth();
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [kategoriOpen, setKategoriOpen] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const [search, setSearch] = useState(searchParams.get('search') || '');
    
    const dropdownRef = useRef(null);

    const isAdmin = user?.role === 'admin';
    const isOrganizer = user?.role === 'organizer';

    // Close dropdown on click outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setKategoriOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearch = (e) => {
        e.preventDefault();
        if (search.trim()) {
            navigate(`/events?search=${encodeURIComponent(search.trim())}`);
        } else {
            navigate(`/events`);
        }
    };

    return (
        <div className="min-h-screen flex flex-col relative" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            <nav className="backdrop-blur-lg border-b sticky top-0 z-50 transition-colors"
                style={{ backgroundColor: 'var(--bg-surface-80)', borderColor: 'var(--border-soft)' }}>
                <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center h-16 gap-4 lg:gap-8">
                        {/* 1. Logo */}
                        <Link to={isAdmin ? '/admin/dashboard' : '/'} className="text-2xl font-bold tracking-tight shrink-0 flex items-center" style={{ color: 'var(--text-primary)' }}>
                            ur<span style={{ color: 'var(--color-primary)' }}>Ticket</span>
                        </Link>

                        {/* 2. Kategori Megamenu — hidden for admin */}
                        {!isAdmin && (
                        <div className="relative hidden md:block shrink-0" ref={dropdownRef}>
                            <button 
                                onClick={() => setKategoriOpen(!kategoriOpen)}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-colors group hover:bg-[var(--color-primary)] hover:text-white"
                                style={{ color: 'var(--text-primary)' }}
                            >
                                <Grid size={18} className="group-hover:text-white" style={{ color: 'var(--color-primary)' }} />
                                <span className="group-hover:text-white">Kategori</span>
                            </button>

                            {/* Dropdown Content */}
                            {kategoriOpen && (
                                <div className="absolute top-full left-0 mt-2 w-[400px] rounded-2xl shadow-2xl border p-4 grid grid-cols-2 gap-2"
                                    style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-surface)' }}>
                                    <h3 className="col-span-2 text-sm font-bold mb-2 pb-2 border-b" style={{ borderColor: 'var(--border-softer)' }}>Kategori Konser</h3>
                                    {CATEGORIES.map((cat, idx) => {
                                        const Icon = cat.icon;
                                        return (
                                            <Link 
                                                key={idx} 
                                                to={`/events?category=${encodeURIComponent(cat.name)}`}
                                                onClick={() => setKategoriOpen(false)}
                                                className="flex items-center gap-3 p-3 rounded-xl transition-colors group hover:bg-[var(--color-primary)]"
                                                style={{ color: 'var(--text-secondary)' }}
                                            >
                                                <div className="w-8 h-8 rounded-full flex items-center justify-center transition-colors group-hover:bg-white/20" style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--color-primary)' }}>
                                                    <Icon size={16} className="group-hover:text-white" />
                                                </div>
                                                <span className="text-sm font-medium group-hover:text-white">{cat.name}</span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                        )}

                        {/* 3. Search Bar — hidden for admin */}
                        {!isAdmin && (
                        <form onSubmit={handleSearch} className="flex-1 max-w-2xl hidden md:flex relative">
                            <input
                                type="text"
                                placeholder="Cari konser atau artis..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-full text-sm focus:outline-none transition-all border"
                                style={{ backgroundColor: 'var(--bg-muted-50)', color: 'var(--text-primary)' }}
                            />
                            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                        </form>
                        )}

                        {/* Admin nav links */}
                        {isAdmin && (
                        <div className="hidden md:flex items-center gap-6 ml-4">
                            <Link to="/admin/dashboard" className="text-sm font-semibold hover:opacity-70 transition-opacity" style={{ color: 'var(--text-primary)' }}>Dashboard</Link>
                            <Link to="/admin/events" className="text-sm font-semibold hover:opacity-70 transition-opacity" style={{ color: 'var(--text-secondary)' }}>Kelola Konser</Link>
                            <Link to="/admin/users" className="text-sm font-semibold hover:opacity-70 transition-opacity" style={{ color: 'var(--text-secondary)' }}>Kelola User</Link>
                        </div>
                        )}


                        {/* 4. Right Menu */}
                        <div className="flex items-center gap-4 ml-auto shrink-0">
                            {isOrganizer && (
                                <>
                                    <Link to="/organizer/dashboard" className="hidden lg:flex text-sm font-semibold hover:opacity-80" style={{ color: 'var(--text-secondary)' }}>Dashboard Organizer</Link>
                                    <Link to="/organizer/scanners" className="hidden lg:flex text-sm font-semibold hover:opacity-80" style={{ color: 'var(--text-secondary)' }}>Kelola Scanner</Link>
                                </>
                            )}

                            {(isOrganizer || hasActiveScanner) && (
                                <Link to="/scan" className="hidden lg:flex items-center gap-1.5 text-sm font-semibold hover:opacity-80" style={{ color: 'var(--color-primary)' }}>
                                    <ScanLine size={16} /> Scan Tiket
                                </Link>
                            )}

                            {user && !isAdmin && (pendingScannerCount > 0 || scannerAssignments?.length > 0) && (
                                <Link to="/scanner" className="hidden lg:flex items-center gap-1.5 text-sm font-semibold hover:opacity-80" style={{ color: 'var(--text-primary)' }}>
                                    <span>Tugas Scanner</span>
                                    {pendingScannerCount > 0 && (
                                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                                            {pendingScannerCount}
                                        </span>
                                    )}
                                </Link>
                            )}

                            {user && !isAdmin && (
                                <Link to="/my-tickets" className="hidden lg:flex items-center gap-2 text-sm font-semibold hover:opacity-80 transition-opacity" style={{ color: 'var(--text-primary)' }}>
                                    <Ticket size={18} /> Tiket Saya
                                </Link>
                            )}

                            {user ? (
                                <Link to="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-full border transition-colors group hover:bg-[var(--color-primary)] hover:border-transparent" style={{ borderColor: 'var(--border-color)' }}>
                                    <Avatar src={user?.avatar_url || user?.avatar} name={user?.name} size="sm" />
                                    <span className="text-sm font-semibold hidden sm:block group-hover:text-white max-w-[110px] truncate" style={{ color: 'var(--text-primary)' }}>
                                        {user?.name?.split(' ')[0] || 'Akun'}
                                    </span>
                                </Link>
                            ) : (
                                <>
                                    <Link to="/register" className="text-sm font-semibold transition-colors hover:opacity-80" style={{ color: 'var(--text-primary)' }}>Daftar</Link>
                                    <Link to="/login" className="flex items-center gap-2 px-4 py-2 rounded-full text-white text-sm font-semibold transition-all hover:opacity-90 hover:scale-105" style={{ backgroundColor: 'var(--color-primary)' }}>
                                        <LogIn size={15} /> Masuk
                                    </Link>
                                </>
                            )}

                            {/* Mobile Toggle */}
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

                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t px-4 py-4 space-y-4 shadow-lg" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-surface)' }}>
                        <form onSubmit={(e) => { handleSearch(e); setMobileMenuOpen(false); }} className="relative">
                            <input
                                type="text"
                                placeholder="Cari konser..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-full text-sm border"
                                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}
                            />
                            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                        </form>
                        
                        <div className="grid grid-cols-2 gap-2">
                            {CATEGORIES.map((cat, idx) => (
                                <Link 
                                    key={idx} 
                                    to={`/?category=${encodeURIComponent(cat.name)}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-2 p-2 rounded-lg text-sm transition-colors group hover:bg-[var(--color-primary)] hover:text-white"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    <cat.icon size={14} className="group-hover:text-white" style={{ color: 'var(--color-primary)' }} /> 
                                    <span className="group-hover:text-white">{cat.name}</span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </nav>

            <main className="flex-1 w-full mx-auto pb-8">
                <Outlet />
            </main>

            {!isAdmin && !isOrganizer && <ChatbotWidget />}

            <footer className="border-t py-8 text-center text-sm transition-colors mt-auto" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)' }}>
                &copy; {new Date().getFullYear()} urTicket. All rights reserved.
            </footer>
        </div>
    );
}
