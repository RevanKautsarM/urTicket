import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import publicService from '../../services/publicService';
import EventCard from '../../components/EventCard';
import { Ticket, AlertCircle } from 'lucide-react';

export default function EventsList() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const searchQuery = searchParams.get('search') || '';
    const categoryQuery = searchParams.get('category') || '';

    const loadEvents = () => {
        setLoading(true);
        setError('');
        const query = searchQuery || categoryQuery;
        publicService.getEvents({ search: query })
            .then(res => {
                let fetched = res.data.events || [];
                if (categoryQuery && categoryQuery !== 'Semua') {
                    fetched = fetched.filter(e => e.category?.name === categoryQuery);
                }
                setEvents(fetched);
            })
            .catch(() => setError('Gagal memuat daftar event. Silakan coba lagi.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadEvents();
    }, [searchQuery, categoryQuery]);

    const title = searchQuery
        ? `Hasil pencarian "${searchQuery}"`
        : categoryQuery
            ? `Kategori: ${categoryQuery}`
            : 'Semua Event';

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h1>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {loading ? 'Memuat daftar event...' : `${events.length} event tersedia`}
                    </p>
                </div>
                {(searchQuery || categoryQuery) && (
                    <button
                        onClick={() => navigate('/events')}
                        className="text-xs font-semibold hover:underline cursor-pointer"
                        style={{ color: 'var(--color-primary)' }}
                    >
                        Reset Filter
                    </button>
                )}
            </div>

            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map(n => (
                        <div
                            key={n}
                            className="rounded-2xl border overflow-hidden animate-pulse"
                            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}
                        >
                            <div className="aspect-[16/10]" style={{ backgroundColor: 'var(--bg-muted)' }} />
                            <div className="p-5 space-y-3">
                                <div className="h-4 w-24 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                                <div className="h-5 w-3/4 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="rounded-2xl border p-12 text-center space-y-3" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <AlertCircle size={36} className="mx-auto text-red-500" />
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{error}</p>
                    <button
                        onClick={loadEvents}
                        className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                        Coba Lagi
                    </button>
                </div>
            ) : events.length === 0 ? (
                <div className="rounded-2xl border p-12 text-center space-y-3" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <Ticket size={40} className="mx-auto" style={{ color: 'var(--text-muted)' }} />
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Event tidak ditemukan</h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Coba ubah kata kunci pencarian atau kembali ke beranda.
                    </p>
                    <button
                        onClick={() => navigate('/')}
                        className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                        Kembali ke Beranda
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {events.map(event => (
                        <EventCard key={event.id} event={event} />
                    ))}
                </div>
            )}
        </div>
    );
}
