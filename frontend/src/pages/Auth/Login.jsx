import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useGoogleLogin } from '@react-oauth/google';

export default function Login() {
    const { login, googleLogin, githubLogin } = useAuth();
    const navigate = useNavigate();
    const [isAdminLogin, setIsAdminLogin] = useState(false);
    const [form, setForm] = useState({ email: '', password: '' });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const handleGoogleLoginSuccess = async (tokenResponse) => {
        setLoading(true); setErrors({});
        try { await googleLogin({ access_token: tokenResponse.access_token }); navigate('/dashboard'); }
        catch (err) { setErrors({ general: err.response?.data?.message || 'Login dengan Google gagal.' }); }
        finally { setLoading(false); }
    };

    const handleGithubLoginSimulate = async () => {
        setLoading(true); setErrors({});
        try { await githubLogin({ access_token: 'dummy_github_token' }); navigate('/dashboard'); }
        catch (err) { setErrors({ general: err.response?.data?.message || 'Login dengan GitHub gagal.' }); }
        finally { setLoading(false); }
    };

    const handleGoogleLoginSimulate = async () => {
        setLoading(true); setErrors({});
        try { await googleLogin({ access_token: 'dummy_google_token' }); navigate('/dashboard'); }
        catch (err) { setErrors({ general: err.response?.data?.message || 'Login dengan Google (Simulasi) gagal.' }); }
        finally { setLoading(false); }
    };

    const loginWithGoogle = useGoogleLogin({
        onSuccess: handleGoogleLoginSuccess,
        onError: () => { console.warn('Google SDK Error. Beralih ke simulasi...'); handleGoogleLoginSimulate(); }
    });

    const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: '' }); };

    const handleSubmitAdmin = async (e) => {
        e.preventDefault(); setLoading(true); setErrors({});
        try {
            const data = await login(form);
            navigate(data.user.role === 'admin' ? '/admin/dashboard' : data.user.role === 'organizer' ? '/organizer/dashboard' : '/dashboard');
        } catch (err) {
            if (err.response?.status === 422) setErrors(err.response.data.errors || {});
            else if (err.response?.status === 401 || err.response?.status === 403) setErrors({ general: err.response.data.message });
            else setErrors({ general: 'Terjadi kesalahan. Silakan coba lagi.' });
        } finally { setLoading(false); }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 transition-colors"
            style={{ background: 'linear-gradient(135deg, var(--bg-base) 0%, color-mix(in srgb, #7c3aed 20%, var(--bg-base)) 50%, var(--bg-base) 100%)' }}>
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Stay<span className="text-purple-400">Ticket</span>
                    </h1>
                    <p className="mt-2" style={{ color: 'var(--text-secondary)' }}>Masuk ke akun Anda</p>
                </div>

                <div className="backdrop-blur-xl rounded-2xl p-8 shadow-2xl"
                    style={{ backgroundColor: 'var(--bg-surface-80)', border: '1px solid var(--border-soft)' }}>
                    {errors.general && (
                        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{errors.general}</div>
                    )}

                    {!isAdminLogin ? (
                        <div className="space-y-4">
                            <button onClick={() => loginWithGoogle()} disabled={loading}
                                className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-gray-100 text-gray-900 font-semibold transition-all duration-200 disabled:opacity-50">
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                                {loading ? 'Memproses...' : 'Sign in with Google'}
                            </button>

                            <button onClick={handleGithubLoginSimulate} disabled={loading}
                                className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl font-semibold transition-all duration-200 border disabled:opacity-50"
                                style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}>
                                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                </svg>
                                {loading ? 'Memproses...' : 'Sign in with GitHub'}
                            </button>

                            <div className="relative flex items-center py-2">
                                <div className="flex-grow border-t" style={{ borderColor: 'var(--border-color)' }}></div>
                                <span className="flex-shrink-0 mx-4 text-sm" style={{ color: 'var(--text-muted)' }}>Atau</span>
                                <div className="flex-grow border-t" style={{ borderColor: 'var(--border-color)' }}></div>
                            </div>

                            <button onClick={() => setIsAdminLogin(true)}
                                className="w-full py-3 px-4 rounded-xl font-semibold transition-all duration-200"
                                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}>
                                Login sebagai Admin
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmitAdmin} className="space-y-5">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email Admin</label>
                                <input id="email" name="email" type="email" value={form.email} onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-200"
                                    style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-soft)', color: 'var(--text-primary)' }}
                                    placeholder="admin@stayticket.com" />
                                {errors.email && <p className="mt-1 text-sm text-red-400">{errors.email[0] || errors.email}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Password</label>
                                <input id="password" name="password" type="password" value={form.password} onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all duration-200"
                                    style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-soft)', color: 'var(--text-primary)' }}
                                    placeholder="••••••••" />
                                {errors.password && <p className="mt-1 text-sm text-red-400">{errors.password[0] || errors.password}</p>}
                            </div>

                            <button type="submit" disabled={loading}
                                className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-all duration-200 disabled:opacity-50 cursor-pointer shadow-lg shadow-purple-500/25">
                                {loading ? 'Memproses...' : 'Masuk Admin'}
                            </button>

                            <button type="button" onClick={() => setIsAdminLogin(false)}
                                className="w-full py-2 transition-colors text-sm" style={{ color: 'var(--text-secondary)' }}>
                                Batal (Kembali ke Login User)
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
