import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import eventService from '../../../services/eventService';

export default function EventList() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        try {
            const res = await eventService.getAllAdmin();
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
            await eventService.deleteAdmin(id);
            fetchEvents();
        } catch (error) {
            alert('Gagal menghapus event.');
        }
    };

    if (loading) {
        return <div className="text-white text-center py-10">Memuat data...</div>;
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white">Manajemen Event</h1>
                    <p className="text-gray-400 text-sm">Kelola daftar event, harga, dan kuota tiket.</p>
                </div>
                <Link
                    to="/admin/events/create"
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors font-medium"
                >
                    <Plus size={18} />
                    Tambah Event
                </Link>
            </div>

            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-300">
                        <thead className="bg-gray-900/50 text-gray-400 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Event</th>
                                <th className="px-6 py-4">Kategori</th>
                                <th className="px-6 py-4">Harga / Kuota</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {events.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                                        Belum ada event. Silakan tambah baru.
                                    </td>
                                </tr>
                            ) : (
                                events.map((event) => (
                                    <tr key={event.id} className="hover:bg-gray-700/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                {event.poster ? (
                                                    <img src={`http://localhost:8000/storage/${event.poster}`} alt={event.title} className="w-12 h-12 rounded object-cover" />
                                                ) : (
                                                    <div className="w-12 h-12 rounded bg-gray-700 flex items-center justify-center text-xs">No Img</div>
                                                )}
                                                <div>
                                                    <div className="font-semibold text-white">{event.title}</div>
                                                    <div className="text-xs text-gray-500">{new Date(event.date).toLocaleDateString('id-ID')} - {event.location}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{event.category?.name}</td>
                                        <td className="px-6 py-4">
                                            <div>Rp {event.price.toLocaleString('id-ID')}</div>
                                            <div className="text-xs text-gray-500">{event.quota} Tiket</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                                                event.status === 'published' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                                                event.status === 'draft' ? 'bg-gray-500/10 text-gray-400 border border-gray-500/20' :
                                                event.status === 'cancelled' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                                'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                            }`}>
                                                {event.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-3">
                                                <Link to={`/admin/events/${event.id}/edit`} className="text-gray-400 hover:text-blue-400 transition-colors">
                                                    <Edit2 size={18} />
                                                </Link>
                                                <button onClick={() => handleDelete(event.id)} className="text-gray-400 hover:text-red-400 transition-colors">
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
