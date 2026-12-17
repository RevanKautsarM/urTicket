import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import eventService from '../../../services/eventService';

export default function EventList({ scope = 'admin' }) {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            const res = await eventService.getAllAdmin(scope);
            setEvents(res.data.events);
        } catch (error) {
            console.error('Failed to fetch events', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Yakin ingin menghapus event ini?')) return;
        try {
            await eventService.deleteAdmin(id, scope);
            fetchEvents();
        } catch (error) {
            alert('Gagal menghapus konser.');
        }
    };

    if (loading) {
        return <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>Memuat data...</div>;
    }

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Manajemen Konser</h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Kelola daftar konser, harga, dan kuota tiket.</p>
                </div>
                <Link
                    to={`/${scope}/events/create`}
                    className="flex items-center gap-2 px-4 py-2 hover:opacity-90 text-white rounded-lg transition-colors font-medium"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                >
                    <Plus size={18} />
                    Tambah Konser
                </Link>
            </div>

            <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm" style={{ color: 'var(--text-primary)' }}>
                        <thead className="text-xs uppercase font-semibold" style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-muted)' }}>
                            <tr>
                                <th className="px-6 py-4 border-b" style={{ borderColor: 'var(--border-soft)' }}>Konser</th>
                                <th className="px-6 py-4">Kategori</th>
                                <th className="px-6 py-4">Total Pendapatan</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {events.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-[var(--text-muted)]">
                                        Belum ada event. Silakan tambah baru.
                                    </td>
                                </tr>
                            ) : (
                                events.map((event) => (
                                    <tr key={event.id} className="hover:bg-[var(--bg-muted)]/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                {event.poster ? (
                                                    <img src={event.poster?.startsWith('http') ? event.poster : `http://localhost:8000/storage/${event.poster}`} alt={event.title} className="w-12 h-12 rounded object-cover" />
                                                ) : (
                                                    <div className="w-12 h-12 rounded bg-[var(--bg-muted)] flex items-center justify-center text-xs">No Img</div>
                                                )}
                                                <div>
                                                    <div className="font-semibold text-white">{event.title}</div>
                                                    <div className="text-xs text-[var(--text-muted)]">{new Date(event.date).toLocaleDateString('id-ID')} - {event.location}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{event.category?.name}</td>
                                        <td className="px-6 py-4">
                                            {(() => {
                                                const totalRevenue = event.tiers && event.tiers.length > 0
                                                    ? event.tiers.reduce((sum, t) => sum + ((t.price || 0) * (t.quota || 0)), 0)
                                                    : (event.price || 0) * (event.quota || 0);
                                                const fmt = (n) => {
                                                    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`;
                                                    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
                                                    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}rb`;
                                                    return `${n}`;
                                                };
                                                const totalQuota = event.tiers && event.tiers.length > 0
                                                    ? event.tiers.reduce((sum, t) => sum + (t.quota || 0), 0)
                                                    : event.quota;
                                                return (
                                                    <>
                                                        <div className="font-semibold text-white">Rp {fmt(totalRevenue)}</div>
                                                        <div className="text-xs text-[var(--text-muted)]">{totalQuota} tiket tersedia</div>
                                                    </>
                                                );
                                            })()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                                                event.status === 'published' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                                                event.status === 'draft' ? 'bg-gray-500/10 text-[var(--text-secondary)] border border-gray-500/20' :
                                                event.status === 'cancelled' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                                'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                            }`}>
                                                {event.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-3">
                                                <Link to={`/${scope}/events/${event.id}/edit`} className="text-[var(--text-secondary)] hover:text-blue-400 transition-colors">
                                                    <Edit2 size={18} />
                                                </Link>
                                                <button onClick={() => handleDelete(event.id)} className="text-[var(--text-secondary)] hover:text-red-400 transition-colors">
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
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
