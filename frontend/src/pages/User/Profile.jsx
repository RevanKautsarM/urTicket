import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import ticketService from '../../services/ticketService';
import orderService from '../../services/orderService';
import {
    LayoutGrid, User, ShieldCheck, Receipt, Settings, Ticket,
    LogOut, Sun, Moon, Camera, Loader2, CheckCircle2, AlertCircle,
    ArrowRight, Edit2
} from 'lucide-react';

const MENU_ITEMS = [
    { key: 'overview', label: 'Ringkasan', icon: LayoutGrid },
    { key: 'personal', label: 'Informasi Pribadi', icon: User },
    { key: 'security', label: 'Keamanan Akun', icon: ShieldCheck },
    { key: 'transactions', label: 'Riwayat Transaksi', icon: Receipt },
    { key: 'preferences', label: 'Preferensi', icon: Settings },
];

export default function Profile() {
    const { user, logout, setUser } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('overview');
    const [ticketsCount, setTicketsCount] = useState(0);
    const [orders, setOrders] = useState([]);
    const [loadingData, setLoadingData] = useState(true);
    const [txFilter, setTxFilter] = useState('all');

    // Edit Profile state
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(user?.name || '');
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(null);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', message: '' });

    useEffect(() => {
        if (user?.name) setName(user.name);
    }, [user]);

    useEffect(() => {
        setLoadingData(true);
        Promise.all([
            ticketService.getTickets().catch(() => ({ data: { tickets: [] } })),
            orderService.getOrders().catch(() => ({ data: { orders: [] } })),
        ])
            .then(([tRes, oRes]) => {
                setTicketsCount((tRes.data.tickets || []).length);
                setOrders(oRes.data.orders || []);
            })
            .finally(() => setLoadingData(false));
    }, []);

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setFeedback({ type: 'error', message: 'Nama lengkap tidak boleh kosong.' });
            return;
        }
        setSaving(true);
        setFeedback({ type: '', message: '' });

        try {
            const formData = new FormData();
            formData.append('name', name.trim());
            if (avatarFile) formData.append('avatar', avatarFile);

            const res = await api.post('/profile', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (res.data.user && setUser) {
                setUser(res.data.user);
            }
            setIsEditing(false);
            setAvatarFile(null);
            setFeedback({ type: 'success', message: res.data.message || 'Profil berhasil diperbarui.' });
        } catch (err) {
            setFeedback({
                type: 'error',
                message: err.response?.data?.message || 'Gagal memperbarui profil.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const initials = (user?.name || 'U')
        .split(' ')
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const filteredOrders = orders.filter(o => (txFilter === 'all' ? true : o.status === txFilter));

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* ── Sidebar ── */}
                <aside className="lg:col-span-4 xl:col-span-3 space-y-6">
                    <div className="rounded-2xl border p-6" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <div className="flex items-center gap-3.5 pb-5 border-b" style={{ borderColor: 'var(--border-softer)' }}>
                            <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center font-bold text-white shrink-0"
                                style={{ backgroundColor: 'var(--color-primary)' }}>
                                {user?.avatar ? (
                                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span>{initials}</span>
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="font-bold text-sm truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
                                <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize"
                                    style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
                                    {user?.role || 'Customer'}
                                </span>
                            </div>
                        </div>

                        {/* Navigation Menu */}
                        <nav className="mt-4 flex lg:flex-col gap-1 overflow-x-auto scrollbar-hide pb-1 lg:pb-0">
                            {MENU_ITEMS.map(item => {
                                const Icon = item.icon;
                                const isActive = activeTab === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        onClick={() => { setActiveTab(item.key); setFeedback({ type: '', message: '' }); }}
                                        className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium shrink-0 lg:w-full text-left cursor-pointer"
                                        style={{
                                            backgroundColor: isActive ? 'var(--color-primary-light)' : 'transparent',
                                            color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                                            fontWeight: isActive ? 600 : 500,
                                        }}
                                    >
                                        <Icon size={17} />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}

                            <Link
                                to="/my-tickets"
                                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium shrink-0 lg:w-full hover:opacity-80"
                                style={{ color: 'var(--text-secondary)' }}
                            >
                                <span className="flex items-center gap-3">
                                    <Ticket size={17} />
                                    <span>Tiket Saya</span>
                                </span>
                                <ArrowRight size={14} />
                            </Link>
                        </nav>
                    </div>
                </aside>

                {/* ── Main Content ── */}
                <main className="lg:col-span-8 xl:col-span-9">
                    <div className="rounded-2xl border p-6 sm:p-8" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>

                        {/* 1. RINGKASAN */}
                        {activeTab === 'overview' && (
                            <div className="space-y-6">
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                                        Halo, {user?.name?.split(' ')[0] || 'Pengguna'}
                                    </h1>
                                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                                        Kelola informasi akun, preferensi, dan riwayat transaksi Anda di sini.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                        <div className="flex items-center justify-between">
                                            <Ticket size={20} style={{ color: 'var(--color-primary)' }} />
                                            <Link to="/my-tickets" className="text-xs font-semibold hover:underline" style={{ color: 'var(--color-primary)' }}>
                                                Lihat Tiket →
                                            </Link>
                                        </div>
                                        <p className="text-2xl font-bold mt-3" style={{ color: 'var(--text-primary)' }}>
                                            {loadingData ? '—' : ticketsCount}
                                        </p>
                                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Total tiket dimiliki</p>
                                    </div>

                                    <div className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                        <div className="flex items-center justify-between">
                                            <Receipt size={20} style={{ color: 'var(--color-primary)' }} />
                                            <button onClick={() => setActiveTab('transactions')} className="text-xs font-semibold hover:underline cursor-pointer" style={{ color: 'var(--color-primary)' }}>
                                                Lihat Riwayat →
                                            </button>
                                        </div>
                                        <p className="text-2xl font-bold mt-3" style={{ color: 'var(--text-primary)' }}>
                                            {loadingData ? '—' : orders.length}
                                        </p>
                                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Total transaksi</p>
                                    </div>
                                </div>

                                <div className="rounded-xl border p-5 space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Informasi Akun</h2>
                                        <button onClick={() => setActiveTab('personal')} className="text-xs font-semibold hover:underline cursor-pointer" style={{ color: 'var(--color-primary)' }}>
                                            Edit Profil
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Nama Lengkap</p>
                                            <p className="font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Email</p>
                                            <p className="font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>{user?.email}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2. INFORMASI PRIBADI */}
                        {activeTab === 'personal' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Informasi Pribadi</h2>
                                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>Perbarui nama dan foto profil akun Anda.</p>
                                    </div>
                                    {!isEditing && (
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                                            style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                        >
                                            <Edit2 size={14} /> Edit Profil
                                        </button>
                                    )}
                                </div>

                                {feedback.message && (
                                    <div className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${feedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : 'bg-red-500/10 border-red-500/30 text-red-500'}`}>
                                        {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                                        <span>{feedback.message}</span>
                                    </div>
                                )}

                                <form onSubmit={handleSaveProfile} className="space-y-5 max-w-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 rounded-full overflow-hidden flex items-center justify-center font-bold text-white shrink-0"
                                            style={{ backgroundColor: 'var(--color-primary)' }}>
                                            {avatarPreview || user?.avatar ? (
                                                <img src={avatarPreview || user.avatar} alt={user?.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span>{initials}</span>
                                            )}
                                        </div>
                                        {isEditing && (
                                            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                                                <Camera size={14} />
                                                <span>Ganti Foto</span>
                                                <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                                            </label>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Nama Lengkap</label>
                                        <input
                                            type="text"
                                            value={name}
                                            disabled={!isEditing}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none disabled:opacity-60"
                                            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email</label>
                                        <input
                                            type="email"
                                            value={user?.email || ''}
                                            disabled
                                            className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none opacity-60 cursor-not-allowed"
                                            style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                        />
                                        <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>Email terhubung dengan akun dan tidak dapat diubah.</p>
                                    </div>

                                    {isEditing && (
                                        <div className="flex items-center gap-3 pt-2">
                                            <button
                                                type="submit"
                                                disabled={saving}
                                                className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                                                style={{ backgroundColor: 'var(--color-primary)' }}
                                            >
                                                {saving && <Loader2 size={14} className="animate-spin" />}
                                                <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setIsEditing(false); setName(user?.name || ''); setAvatarFile(null); setAvatarPreview(null); }}
                                                className="px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer"
                                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                                            >
                                                Batal
                                            </button>
                                        </div>
                                    )}
                                </form>
                            </div>
                        )}

                        {/* 3. KEAMANAN AKUN */}
                        {activeTab === 'security' && (
                            <div className="space-y-6">
                                <div>
                                    <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Keamanan Akun</h2>
                                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>Kelola sesi login dan keamanan akun Anda.</p>
                                </div>

                                <div className="rounded-xl border p-5 space-y-2" style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Autentikasi Akun</p>
                                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                        Sesi Anda dilindungi oleh Laravel Sanctum Token. Fitur ubah password mandiri belum tersedia pada API backend saat ini.
                                    </p>
                                </div>

                                <div className="pt-2">
                                    <button
                                        onClick={handleLogout}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 cursor-pointer"
                                    >
                                        <LogOut size={15} />
                                        <span>Keluar dari Akun</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* 4. RIWAYAT TRANSAKSI */}
                        {activeTab === 'transactions' && (
                            <div className="space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Riwayat Transaksi</h2>
                                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>Daftar pesanan dan status pembayaran Anda.</p>
                                    </div>
                                    <select
                                        value={txFilter}
                                        onChange={(e) => setTxFilter(e.target.value)}
                                        className="px-3 py-2 rounded-xl text-xs font-semibold border outline-none cursor-pointer"
                                        style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                    >
                                        <option value="all">Semua Status</option>
                                        <option value="paid">Lunas (Paid)</option>
                                        <option value="pending">Menunggu Pembayaran</option>
                                        <option value="cancelled">Dibatalkan</option>
                                    </select>
                                </div>

                                {loadingData ? (
                                    <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>Memuat transaksi...</div>
                                ) : filteredOrders.length === 0 ? (
                                    <div className="rounded-xl border p-10 text-center" style={{ borderColor: 'var(--border-soft)' }}>
                                        <Receipt size={32} className="mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
                                        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Belum ada transaksi</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {filteredOrders.map(order => (
                                            <div key={order.id} className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                                style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                                <div>
                                                    <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{order.order_number}</p>
                                                    <p className="font-bold text-sm mt-0.5" style={{ color: 'var(--text-primary)' }}>
                                                        {order.event?.title || 'Event'}
                                                    </p>
                                                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                                        {order.quantity} tiket · {new Date(order.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <div className="text-right">
                                                        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                                            Rp {Number(order.total_price).toLocaleString('id-ID')}
                                                        </p>
                                                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${order.status === 'paid' ? 'bg-emerald-500/15 text-emerald-500' : order.status === 'pending' ? 'bg-amber-500/15 text-amber-500' : 'bg-red-500/15 text-red-500'}`}>
                                                            {order.status}
                                                        </span>
                                                    </div>
                                                    {order.status === 'pending' && (
                                                        <Link
                                                            to={`/payment/${order.order_number}`}
                                                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                                                            style={{ backgroundColor: 'var(--color-primary)' }}
                                                        >
                                                            Bayar
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* 5. PREFERENSI */}
                        {activeTab === 'preferences' && (
                            <div className="space-y-6">
                                <div>
                                    <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Preferensi</h2>
                                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>Sesuaikan tampilan aplikasi urTicket.</p>
                                </div>

                                <div className="rounded-xl border p-5 flex items-center justify-between"
                                    style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                    <div className="flex items-center gap-3">
                                        {theme === 'dark' ? <Moon size={20} style={{ color: 'var(--color-primary)' }} /> : <Sun size={20} style={{ color: 'var(--color-primary)' }} />}
                                        <div>
                                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Mode Tampilan</p>
                                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                                Saat ini: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={toggleTheme}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                                        style={{ backgroundColor: 'var(--color-primary)' }}
                                    >
                                        Ganti ke {theme === 'dark' ? 'Light' : 'Dark'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
