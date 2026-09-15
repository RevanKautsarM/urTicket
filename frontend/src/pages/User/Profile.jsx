import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { User, Image as ImageIcon, CheckCircle2, Loader2, Moon, Sun, Ticket, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

export default function Profile() {
    const { user, setUser, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    
    const [name, setName] = useState(user?.name || '');
    const [avatarFile, setAvatarFile] = useState(null);
    const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null);
    
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleAvatarChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAvatarFile(file);
            setAvatarPreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');
        
        try {
            const formData = new FormData();
            formData.append('name', name);
            if (avatarFile) {
                formData.append('avatar', avatarFile);
            }
            
            const response = await api.post('/profile', formData, {
                headers: { 'Content-Type': undefined }
            });
            
            setUser(response.data.user);
            setMessage('Profil berhasil diperbarui!');
        } catch (err) {
            let errorMessage = 'Gagal memperbarui profil.';
            if (err.response?.data?.errors) {
                errorMessage = Object.values(err.response.data.errors).flat().join(', ');
            } else if (err.response?.data?.message) {
                errorMessage = err.response.data.message;
            }
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const isLight = theme === 'light';

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Pengaturan Profil</h1>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Kelola informasi pribadi dan pengaturan akun Anda.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                    <form onSubmit={handleSubmit} className="p-6 rounded-2xl border space-y-6" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <h2 className="text-lg font-semibold border-b pb-2" style={{ color: 'var(--text-primary)', borderColor: 'var(--border-softer)' }}>
                            Informasi Dasar
                        </h2>
                        
                        {message && (
                            <div className="p-3 bg-green-500/10 text-green-500 border border-green-500/20 rounded-xl text-sm flex items-center gap-2">
                                <CheckCircle2 size={16} />
                                {message}
                            </div>
                        )}
                        {error && (
                            <div className="p-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-sm">
                                {error}
                            </div>
                        )}
                        
                        <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
                            <div className="relative group shrink-0">
                                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed flex items-center justify-center relative bg-black/5 dark:bg-white/5" style={{ borderColor: 'var(--border-strong)' }}>
                                    {avatarPreview ? (
                                        <img src={avatarPreview} alt="Avatar Preview" className="w-full h-full object-cover" />
                                    ) : (
                                        <User size={32} className="text-gray-400" />
                                    )}
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                                        <ImageIcon size={20} className="text-white" />
                                    </div>
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={handleAvatarChange}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 space-y-4 w-full">
                                <div>
                                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Nama Lengkap</label>
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2"
                                        style={{ 
                                            backgroundColor: 'var(--bg-muted-50)', 
                                            color: 'var(--text-primary)',
                                            border: '1px solid var(--border-soft)',
                                            '--tw-ring-color': 'var(--brand-primary)'
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email (Hanya Baca)</label>
                            <input
                                type="email"
                                value={user?.email || ''}
                                readOnly
                                disabled
                                className="w-full px-4 py-2.5 rounded-xl text-sm opacity-60 cursor-not-allowed"
                                style={{ 
                                    backgroundColor: 'var(--bg-muted)', 
                                    color: 'var(--text-secondary)',
                                    border: '1px solid var(--border-soft)'
                                }}
                            />
                        </div>

                        <div className="pt-4 border-t flex justify-end" style={{ borderColor: 'var(--border-softer)' }}>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 bg-purple-600 text-white rounded-xl text-sm font-medium hover:bg-purple-700 transition-colors disabled:opacity-70 flex items-center gap-2"
                            >
                                {loading && <Loader2 size={16} className="animate-spin" />}
                                Simpan Perubahan
                            </button>
                        </div>
                    </form>
                </div>

                <div className="space-y-6">
                    <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <h2 className="text-lg font-semibold border-b pb-2" style={{ color: 'var(--text-primary)', borderColor: 'var(--border-softer)' }}>
                            Preferensi
                        </h2>
                        
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Tema Tampilan</h3>
                                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    Pilih mode gelap atau terang.
                                </p>
                            </div>
                            <button
                                onClick={toggleTheme}
                                className="w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)', border: '1px solid var(--border-soft)' }}
                            >
                                {isLight ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-purple-500" />}
                            </button>
                        </div>
                    </div>

                    <div className="p-6 rounded-2xl border space-y-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <h2 className="text-lg font-semibold border-b pb-2" style={{ color: 'var(--text-primary)', borderColor: 'var(--border-softer)' }}>
                            Aktivitas
                        </h2>
                        
                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-sm">
                                <span style={{ color: 'var(--text-secondary)' }}>Status Akun</span>
                                <span className="font-medium text-green-500 flex items-center gap-1"><CheckCircle2 size={14}/> Aktif</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span style={{ color: 'var(--text-secondary)' }}>Bergabung Pada</span>
                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                                    {user?.created_at ? new Date(user.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span style={{ color: 'var(--text-secondary)' }}>Role</span>
                                <span className="font-medium capitalize" style={{ color: 'var(--text-primary)' }}>{user?.role || 'User'}</span>
                            </div>
                        </div>

                        <div className="pt-4 mt-4 border-t space-y-3" style={{ borderColor: 'var(--border-softer)' }}>
                            <Link 
                                to={user?.role === 'admin' ? '/admin/dashboard' : user?.role === 'organizer' ? '/organizer/dashboard' : '/dashboard'} 
                                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-purple-600/10 hover:text-purple-500"
                                style={{ color: 'var(--brand-primary)', border: '1px solid var(--border-soft)' }}
                            >
                                <Ticket size={16} />
                                {user?.role === 'user' ? 'Lihat Tiket Saya' : 'Ke Dashboard Utama'}
                            </Link>

                            <button 
                                onClick={logout} 
                                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-medium transition-colors bg-red-600/10 text-red-500 hover:bg-red-600/20"
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
