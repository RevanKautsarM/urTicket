import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useGoogleLogin } from '@react-oauth/google';
import { Ticket, Eye, EyeOff, AlertCircle, Loader2, ShieldCheck, Sparkles, QrCode } from 'lucide-react';

export default function Login() {
    const { login, googleLogin } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const redirectByRole = (user) => {
        if (!user) return navigate('/dashboard');
        if (user.role === 'super_admin' || user.role === 'admin') {
            navigate('/admin/dashboard');
        } else if (user.role === 'organizer') {
            navigate('/organizer/dashboard');
        } else {
            navigate('/my-tickets');
        }
    };

    const loginWithGoogle = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            setLoading(true);
            setErrors({});
            try {
                const data = await googleLogin({ access_token: tokenResponse.access_token });
                redirectByRole(data.user);
            } catch (err) {
                setErrors({ general: err.response?.data?.message || 'Login dengan Google gagal.' });
            } finally {
                setLoading(false);
            }
        },
        onError: () => setErrors({ general: 'Login dengan Google dibatalkan atau gagal.' }),
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});
        try {
            const data = await login(form);
            redirectByRole(data.user);
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || {});
            } else if (err.response?.status === 401 || err.response?.status === 403) {
                setErrors({ general: err.response.data.message });
            } else {
                setErrors({ general: 'Terjadi kesalahan. Silakan coba lagi.' });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            {/* ── Left Branding Panel (Desktop) ── */}
            <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-12 relative overflow-hidden bg-[#171717] text-white">
                <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-25 blur-3xl" style={{ backgroundColor: '#7455E8' }} />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full opacity-15 blur-3xl" style={{ backgroundColor: '#A99AF5' }} />

                <Link to="/" className="relative z-10 flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#7455E8' }}>
                        <Ticket size={20} className="text-white" />
                    </div>
                    <span>ur<span style={{ color: '#A99AF5' }}>Ticket</span></span>
                </Link>

                <div className="relative z-10 space-y-6 max-w-md">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#A99AF5]">
                        <Sparkles size={14} />
                        <span>Modern Event Ticketing</span>
                    </div>
                    <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
                        Satu akun untuk semua pengalaman konser &amp; event.
                    </h1>
                    <p className="text-sm text-gray-400 leading-relaxed">
                        Pesan tiket dengan pemilihan kursi interaktif, simpan e-ticket Anda, dan nikmati keamanan Dynamic QR Code setiap 30 detik.
                    </p>

                    <div className="grid grid-cols-2 gap-4 pt-4">
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                            <QrCode size={18} style={{ color: '#A99AF5' }} />
                            <p className="text-xs font-bold">Dynamic QR</p>
                            <p className="text-[11px] text-gray-400">Anti-screenshot dengan rotasi token 30 detik.</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                            <ShieldCheck size={18} style={{ color: '#A99AF5' }} />
                            <p className="text-xs font-bold">Seat Locking</p>
                            <p className="text-[11px] text-gray-400">Transaksi aman tanpa bentrok kursi.</p>
                        </div>
                    </div>
                </div>

                <p className="relative z-10 text-xs text-gray-500">
                    © {new Date().getFullYear()} urTicket. All rights reserved.
                </p>
            </div>

            {/* ── Right Form Panel ── */}
            <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
                <div className="w-full max-w-md space-y-8">
                    {/* Mobile Brand */}
                    <div className="lg:hidden flex items-center gap-2 text-2xl font-bold">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary)' }}>
                            <Ticket size={18} className="text-white" />
                        </div>
                        <span>ur<span style={{ color: 'var(--color-primary)' }}>Ticket</span></span>
                    </div>

                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                            Masuk ke urTicket
                        </h2>
                        <p className="text-sm mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                            Masukkan email dan password Anda untuk melanjutkan.
                        </p>
                    </div>

                    {errors.general && (
                        <div className="p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 bg-red-500/10 border-red-500/30 text-red-500">
                            <AlertCircle size={16} className="shrink-0 mt-0.5" />
                            <span>{errors.general}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                Email
                            </label>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                                placeholder="nama@email.com"
                                className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                                style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                            />
                            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email[0]}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                    placeholder="••••••••"
                                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                                    style={{ color: 'var(--text-muted)' }}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password[0]}</p>}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            <span>{loading ? 'Memproses...' : 'Masuk'}</span>
                        </button>
                    </form>

                    <div className="relative flex items-center py-1">
                        <div className="flex-grow border-t" style={{ borderColor: 'var(--border-color)' }} />
                        <span className="px-3 text-xs" style={{ color: 'var(--text-muted)' }}>atau</span>
                        <div className="flex-grow border-t" style={{ borderColor: 'var(--border-color)' }} />
                    </div>

                    <button
                        type="button"
                        onClick={() => loginWithGoogle()}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl text-sm font-semibold border hover:opacity-90 disabled:opacity-50 cursor-pointer"
                        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                    >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        <span>Masuk dengan Google</span>
                    </button>

                    <p className="text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Belum punya akun?{' '}
                        <Link to="/register" className="font-semibold hover:underline" style={{ color: 'var(--color-primary)' }}>
                            Daftar sekarang
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
