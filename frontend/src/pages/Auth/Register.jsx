import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Ticket, Eye, EyeOff, AlertCircle, Loader2, User, Building2, CheckCircle2, Sparkles } from 'lucide-react';

export default function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [accountType, setAccountType] = useState('customer'); // 'customer' | 'organizer'
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        brand_name: '',
        pic_name: '',
        phone: '',
        description: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
        setErrors({ ...errors, [e.target.name]: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});
        setSuccessMsg('');

        try {
            await register({
                name: form.name,
                email: form.email,
                password: form.password,
                password_confirmation: form.password_confirmation,
            });

            if (accountType === 'organizer') {
                await api.post('/organizer-applications', {
                    brand_name: form.brand_name,
                    pic_name: form.pic_name || form.name,
                    phone: form.phone,
                    description: form.description,
                });
                setSuccessMsg('Akun dibuat! Permohonan Organizer Anda berstatus pending dan menunggu persetujuan Admin.');
                setTimeout(() => navigate('/my-tickets'), 1800);
            } else {
                navigate('/my-tickets');
            }
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || { general: err.response.data.message });
            } else {
                setErrors({ general: err.response?.data?.message || 'Terjadi kesalahan saat mendaftar.' });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            {/* ── Left Branding Panel (Desktop) ── */}
            <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 relative overflow-hidden bg-[#171717] text-white">
                <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-25 blur-3xl" style={{ backgroundColor: '#7455E8' }} />
                <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full opacity-15 blur-3xl" style={{ backgroundColor: '#A99AF5' }} />

                <Link to="/" className="relative z-10 flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#7455E8' }}>
                        <Ticket size={20} className="text-white" />
                    </div>
                    <span>ur<span style={{ color: '#A99AF5' }}>Ticket</span></span>
                </Link>

                <div className="relative z-10 space-y-5 max-w-md">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-[#A99AF5]">
                        <Sparkles size={14} />
                        <span>Bergabung dengan urTicket</span>
                    </div>
                    <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
                        Mulai jelajahi atau selenggarakan event Anda.
                    </h1>
                    <p className="text-sm text-gray-400 leading-relaxed">
                        Daftar sebagai Customer untuk langsung membeli tiket, atau ajukan akun Organizer untuk mulai menjual tiket event Anda.
                    </p>
                </div>

                <p className="relative z-10 text-xs text-gray-500">
                    © {new Date().getFullYear()} urTicket. All rights reserved.
                </p>
            </div>

            {/* ── Right Form Panel ── */}
            <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
                <div className="w-full max-w-lg space-y-6">
                    <div className="lg:hidden flex items-center gap-2 text-2xl font-bold">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--color-primary)' }}>
                            <Ticket size={18} className="text-white" />
                        </div>
                        <span>ur<span style={{ color: 'var(--color-primary)' }}>Ticket</span></span>
                    </div>

                    <div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                            Buat Akun Baru
                        </h2>
                        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                            Pilih jenis akun yang sesuai dengan kebutuhan Anda.
                        </p>
                    </div>

                    {/* Account Type Selector: Customer vs Organizer */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setAccountType('customer')}
                            className="p-3.5 rounded-xl border text-left transition-all cursor-pointer"
                            style={{
                                backgroundColor: accountType === 'customer' ? 'var(--color-primary-light)' : 'var(--bg-surface)',
                                borderColor: accountType === 'customer' ? 'var(--color-primary)' : 'var(--border-color)',
                            }}
                        >
                            <User size={18} style={{ color: accountType === 'customer' ? 'var(--color-primary)' : 'var(--text-muted)' }} />
                            <p className="text-sm font-bold mt-2" style={{ color: 'var(--text-primary)' }}>Customer</p>
                            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Beli &amp; kelola tiket event</p>
                        </button>

                        <button
                            type="button"
                            onClick={() => setAccountType('organizer')}
                            className="p-3.5 rounded-xl border text-left transition-all cursor-pointer"
                            style={{
                                backgroundColor: accountType === 'organizer' ? 'var(--color-primary-light)' : 'var(--bg-surface)',
                                borderColor: accountType === 'organizer' ? 'var(--color-primary)' : 'var(--border-color)',
                            }}
                        >
                            <Building2 size={18} style={{ color: accountType === 'organizer' ? 'var(--color-primary)' : 'var(--text-muted)' }} />
                            <p className="text-sm font-bold mt-2" style={{ color: 'var(--text-primary)' }}>Organizer</p>
                            <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>Ajukan penyelenggara event</p>
                        </button>
                    </div>

                    {errors.general && (
                        <div className="p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 bg-red-500/10 border-red-500/30 text-red-500">
                            <AlertCircle size={16} className="shrink-0 mt-0.5" />
                            <span>{errors.general}</span>
                        </div>
                    )}

                    {successMsg && (
                        <div className="p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 bg-emerald-500/10 border-emerald-500/30 text-emerald-500">
                            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                            <span>{successMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Nama Lengkap</label>
                                <input
                                    type="text"
                                    name="name"
                                    required
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="Nama Anda"
                                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name[0]}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    required
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="nama@email.com"
                                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email[0]}</p>}
                            </div>
                        </div>

                        {accountType === 'organizer' && (
                            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                                <p className="text-xs font-bold" style={{ color: 'var(--color-primary)' }}>
                                    Informasi Pengajuan Organizer (Menunggu Persetujuan Admin)
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Nama Brand / Penyelenggara</label>
                                        <input
                                            type="text"
                                            name="brand_name"
                                            required
                                            value={form.brand_name}
                                            onChange={handleChange}
                                            placeholder="Contoh: SoundFest ID"
                                            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
                                            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Nomor Telepon</label>
                                        <input
                                            type="text"
                                            name="phone"
                                            required
                                            value={form.phone}
                                            onChange={handleChange}
                                            placeholder="08123456789"
                                            className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
                                            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Deskripsi Singkat</label>
                                    <textarea
                                        name="description"
                                        rows={2}
                                        value={form.description}
                                        onChange={handleChange}
                                        placeholder="Ceritakan event yang akan Anda selenggarakan..."
                                        className="w-full px-3 py-2 rounded-xl text-sm border outline-none"
                                        style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Password</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        name="password"
                                        required
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="Minimal 8 karakter"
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

                            <div>
                                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Konfirmasi Password</label>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password_confirmation"
                                    required
                                    value={form.password_confirmation}
                                    onChange={handleChange}
                                    placeholder="Ulangi password"
                                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            {loading && <Loader2 size={16} className="animate-spin" />}
                            <span>{loading ? 'Memproses...' : accountType === 'organizer' ? 'Daftar & Ajukan Organizer' : 'Daftar Sekarang'}</span>
                        </button>
                    </form>

                    <p className="text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Sudah punya akun?{' '}
                        <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--color-primary)' }}>
                            Masuk di sini
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
