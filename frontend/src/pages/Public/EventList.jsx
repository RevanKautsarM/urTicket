import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import publicService from '../../services/publicService';
import { Calendar, MapPin, Search } from 'lucide-react';

export default function EventList() {
    const [events, setEvents] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [locationFilter, setLocationFilter] = useState('');

    const fetchEvents = (searchVal = '', locVal = '') => {
        setLoading(true);
        publicService.getEvents({ search: searchVal, location: locVal })
            .then(res => {
                setEvents(res.data.events);
                if (res.data.locations) setLocations(res.data.locations);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchEvents(); }, []);

    const handleSearchSubmit = (e) => { e.preventDefault(); fetchEvents(search, locationFilter); };
    const handleLocationChange = (e) => { const loc = e.target.value; setLocationFilter(loc); fetchEvents(search, loc); };
    const handleClearFilters = () => { setSearch(''); setLocationFilter(''); fetchEvents('', ''); };

    return (
        <div className="max-w-7xl mx-auto px-4 py-12">
            <div className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-4">
                    Jelajahi Event Seru
                </h1>
                <p className="max-w-2xl mx-auto text-lg" style={{ color: 'var(--text-secondary)' }}>
                    Temukan dan pesan tiket untuk berbagai acara menarik mulai dari konser, seminar, hingga pameran.
                </p>
            </div>

            <form onSubmit={handleSearchSubmit} className="backdrop-blur-xl rounded-2xl p-6 mb-12 flex flex-col md:flex-row gap-4 items-end shadow-xl"
                style={{ backgroundColor: 'var(--bg-surface-80)', border: '1px solid var(--border-soft)' }}>
                <div className="flex-1 w-full">
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Cari Event</label>
                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Ketik nama konser, seminar..."
                            className="w-full pl-11 pr-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                            style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-soft)', color: 'var(--text-primary)' }}
                        />
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                    </div>
                </div>

                <div className="w-full md:w-64">
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Pilih Daerah / Lokasi</label>
                    <select
                        value={locationFilter}
                        onChange={handleLocationChange}
                        className="w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        style={{ backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-soft)', color: 'var(--text-primary)' }}
                    >
                        <option value="">Semua Lokasi</option>
                        {locations.map((loc, idx) => <option key={idx} value={loc}>{loc}</option>)}
                    </select>
                </div>

                <div className="flex w-full md:w-auto gap-2">
                    <button type="submit" className="flex-1 md:flex-initial px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-all shadow-lg shadow-purple-500/25 cursor-pointer text-center">
                        Cari
                    </button>
                    {(search || locationFilter) && (
                        <button type="button" onClick={handleClearFilters} className="px-4 py-3 rounded-xl font-semibold transition-all cursor-pointer text-center"
                            style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}>
                            Reset
                        </button>
                    )}
                </div>
            </form>

            {loading ? (
                <div className="text-center py-20" style={{ color: 'var(--text-primary)' }}>Memuat event...</div>
            ) : events.length === 0 ? (
                <div className="text-center py-20 rounded-2xl border" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
                    Tidak ditemukan event yang cocok dengan kriteria pencarian Anda.
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {events.map(event => (
                        <div key={event.id} className="rounded-2xl overflow-hidden border hover:border-purple-500/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-500/10 flex flex-col"
                            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
                            <div className="relative h-48 overflow-hidden" style={{ backgroundColor: 'var(--bg-base)' }}>
                                {event.poster ? (
                                    <img src={`http://localhost:8000/storage/${event.poster}`} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>No Image</div>
                                )}
                                <div className="absolute top-4 left-4 bg-purple-600/90 backdrop-blur text-white text-xs font-bold px-3 py-1 rounded-full">
                                    {event.category?.name || 'Umum'}
                                </div>
                            </div>

                            <div className="p-6 flex flex-col flex-grow">
                                <h3 className="text-xl font-bold mb-3 line-clamp-2" style={{ color: 'var(--text-primary)' }}>{event.title}</h3>

                                <div className="space-y-2 mb-6">
                                    <div className="flex items-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        <Calendar size={16} className="mr-2 text-purple-400" />
                                        {new Date(event.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                    </div>
                                    <div className="flex items-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                                        <MapPin size={16} className="mr-2 text-purple-400" />
                                        {event.location}
                                    </div>
                                </div>

                                <div className="mt-auto flex items-center justify-between pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                                    <div>
                                        <p className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>Mulai dari</p>
                                        <p className="text-lg font-bold text-purple-400">Rp {event.price.toLocaleString('id-ID')}</p>
                                    </div>
                                    <Link to={`/events/${event.slug}`} className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-xl transition-colors">
                                        Beli Tiket
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
