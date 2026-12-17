import { useState, useEffect } from 'react';
import { Users, Shield, User, Search, RefreshCw, UserCheck, UserX } from 'lucide-react';
import api from '../../services/api';

export default function UserList() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await api.get('/admin/users');
            setUsers(response.data.users);
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal memuat daftar pengguna');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handlePromote = async (userId) => {
        if (!confirm('Apakah Anda yakin ingin mempromosikan pengguna ini menjadi Organizer?')) return;
        try {
            await api.post(`/admin/users/${userId}/promote`);
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || 'Gagal mempromosikan pengguna');
        }
    };

    const handleDemote = async (userId) => {
        if (!confirm('Apakah Anda yakin ingin menurunkan Organizer ini menjadi user biasa?')) return;
        try {
            await api.post(`/admin/users/${userId}/demote`);
            fetchUsers();
        } catch (err) {
            alert(err.response?.data?.message || 'Gagal menurunkan Organizer');
        }
    };

    const filteredUsers = users.filter(u => 
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Manajemen Pengguna</h1>
                    <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Kelola pengguna dan promosikan Organizer.
                    </p>
                </div>
                <button
                    onClick={fetchUsers}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)', border: '1px solid var(--border-soft)' }}
                >
                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            <div className="rounded-2xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                <div className="p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border-soft)' }}>
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" size={18} />
                        <input
                            type="text"
                            placeholder="Cari pengguna berdasarkan nama atau email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl text-sm transition-all focus:outline-none focus:ring-2"
                            style={{ 
                                backgroundColor: 'var(--bg-muted-50)', 
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-soft)',
                                '--tw-ring-color': 'var(--brand-primary)'
                            }}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="uppercase text-xs" style={{ backgroundColor: 'var(--bg-muted-50)', color: 'var(--text-secondary)' }}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">Pengguna</th>
                                <th className="px-6 py-4 font-semibold">Email</th>
                                <th className="px-6 py-4 font-semibold">Role</th>
                                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y" style={{ borderColor: 'var(--border-softer)' }}>
                            {loading ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        <RefreshCw className="mx-auto h-6 w-6 animate-spin mb-2" />
                                        Memuat data...
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-sm text-red-500">
                                        {error}
                                    </td>
                                </tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        Tidak ada pengguna ditemukan.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((u) => (
                                    <tr key={u.id} className="transition-colors hover:bg-black/5 dark:hover:bg-white/5">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {u.avatar ? (
                                                    <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">
                                                        {u.name.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{u.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4" style={{ color: 'var(--text-secondary)' }}>
                                            {u.email}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${
                                                u.role === 'organizer' 
                                                    ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' 
                                                    : 'bg-gray-500/10 text-[var(--text-muted)] border-gray-500/20'
                                            }`}>
                                                {u.role === 'organizer' ? <Shield size={12} /> : <User size={12} />}
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {u.role === 'user' && (
                                                <button
                                                    onClick={() => handlePromote(u.id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-medium hover:bg-purple-700 transition-colors"
                                                >
                                                    <UserCheck size={14} />
                                                    Jadikan Organizer
                                                </button>
                                            )}
                                            {u.role === 'organizer' && (
                                                <button
                                                    onClick={() => handleDemote(u.id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600/80 text-white rounded-lg text-xs font-medium hover:bg-red-700 transition-colors"
                                                >
                                                    <UserX size={14} />
                                                    Turunkan ke User
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
