import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import publicService from '../../services/publicService';
import { getStorageUrl } from '../../services/api';
import {
    MapPin, Calendar, ArrowRight, Grid, Music, Mic2, Star,
    Music4, Users, Search, Sparkles, Ticket
} from 'lucide-react';

const CATEGORIES = [
    { name: 'Semua', icon: Grid },
    { name: 'Konser Pop', icon: Music },
    { name: 'Konser Rock', icon: Music4 },
    { name: 'K-Pop', icon: Star },
    { name: 'Klasik', icon: Mic2 },
    { name: 'Festival Musik', icon: Users },
];

function EventCardSkeleton() {
    return (
        <div className="rounded-2xl overflow-hidden animate-pulse" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-soft)' }}>
            <div className="aspect-[16/10] w-full" style={{ backgroundColor: 'var(--bg-muted)' }} />
            <div className="p-5 space-y-3">
                <div className="h-4 w-20 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-5 w-3/4 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                <div className="h-4 w-1/2 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
            </div>
        </div>
    );
}

export default function EventList() {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sortBy, setSortBy] = useState('latest');
    const [searchInput, setSearchInput] = useState('');
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const searchQuery = searchParams.get('search') || '';
    const categoryQuery = searchParams.get('category') || '';

    useEffect(() => {
        setSearchInput(searchQuery);
    }, [searchQuery]);

    useEffect(() => {
        setLoading(true);
        const query = searchQuery || categoryQuery;
        publicService.getEvents({ search: query })
            .then(res => {
                let fetched = res.data.events || [];
                if (categoryQuery && categoryQuery !== 'Semua') {
                    fetched = fetched.filter(e => e.category?.name === categoryQuery);
                }
                setEvents(fetched);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [searchQuery, categoryQuery]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        if (searchInput.trim()) {
            searchParams.set('search', searchInput.trim());
        } else {
            searchParams.delete('search');
        }
        setSearchParams(searchParams);
    };

    const handleCategoryClick = (catName) => {
        if (catName === 'Semua') {
            searchParams.delete('category');
        } else {
            searchParams.set('category', catName);
        }
        setSearchParams(searchParams);
    };

    const sortedEvents = useMemo(() => {
        const list = [...events];
        if (sortBy === 'price_asc') {
            return list.sort((a, b) => (a.price || 0) - (b.price || 0));
        }
        if (sortBy === 'date_asc') {
            return list.sort((a, b) => new Date(a.date) - new Date(b.date));
        }
        return list;
    }, [events, sortBy]);

    const featuredEvent = !searchQuery && !categoryQuery && sortedEvents.length > 0 ? sortedEvents[0] : null;

    const renderPoster = (poster) => getStorageUrl(poster);

    const formatPrice = (event) => {
        if (event.tiers && event.tiers.length > 0) {
            const minPrice = Math.min(...event.tiers.map(t => Number(t.price)));
            return minPrice === 0 ? 'Gratis' : `Mulai Rp ${minPrice.toLocaleString('id-ID')}`;
        }
        if (!event.price || Number(event.price) === 0) return 'Gratis';
        return `Rp ${Number(event.price).toLocaleString('id-ID')}`;
    };

    return (
        <div className="w-full min-h-screen" style={{ backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' }}>
            {/* ── Modern Split Hero Section ── */}
            {!searchQuery && !categoryQuery && (
                <section className="border-b" style={{ borderColor: 'var(--border-soft)', backgroundColor: 'var(--bg-surface)' }}>
                    <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                            {/* Left: Headline + Search */}
                            <div className="lg:col-span-7 space-y-6">
                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
                                    style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
                                    <Sparkles size={14} />
                                    <span>Platform Tiket Event Modern</span>
                                </div>

                                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]" style={{ color: 'var(--text-primary)' }}>
                                    Temukan &amp; pesan tiket konser favoritmu di{' '}
                                    <span style={{ color: 'var(--color-primary)' }}>urTicket</span>
                                </h1>

                                <p className="text-base sm:text-lg max-w-xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                    Jelajahi konser musik, festival, dan pertunjukan terbaik dengan pemilihan kursi interaktif dan e-ticket Dynamic QR yang aman.
                                </p>

                                {/* Integrated Search Bar */}
                                <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1">
                                    <div className="relative flex-1">
                                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                                        <input
                                            type="text"
                                            value={searchInput}
                                            onChange={(e) => setSearchInput(e.target.value)}
                                            placeholder="Cari nama event, artis, atau kota..."
                                            className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none border"
                                            style={{
                                                backgroundColor: 'var(--bg-input)',
                                                borderColor: 'var(--border-color)',
                                                color: 'var(--text-primary)',
                                            }}
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="px-6 py-3 rounded-xl text-sm font-semibold text-white shrink-0 hover:opacity-90 cursor-pointer"
                                        style={{ backgroundColor: 'var(--color-primary)' }}
                                    >
                                        Cari Event
                                    </button>
                                </form>
                            </div>

                            {/* Right: Featured Event Spotlight */}
                            <div className="lg:col-span-5">
                                {featuredEvent ? (
                                    <Link
                                        to={`/events/${featuredEvent.slug}`}
                                        className="group block rounded-2xl overflow-hidden border transition-transform duration-200 hover:-translate-y-1"
                                        style={{
                                            backgroundColor: 'var(--bg-base)',
                                            borderColor: 'var(--border-soft)',
                                            boxShadow: 'var(--shadow-md)',
                                        }}
                                    >
                                        <div className="aspect-[16/10] w-full overflow-hidden relative" style={{ backgroundColor: 'var(--bg-muted)' }}>
                                            {featuredEvent.poster ? (
                                                <img
                                                    src={renderPoster(featuredEvent.poster)}
                                                    alt={featuredEvent.title}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <Ticket size={40} style={{ color: 'var(--text-muted)' }} />
                                                </div>
                                            )}
                                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                                                style={{ backgroundColor: 'var(--color-primary)' }}>
                                                Featured
                                            </span>
                                        </div>
                                        <div className="p-5">
                                            <p className="text-xs font-semibold mb-1" style={{ color: 'var(--color-primary)' }}>
                                                {featuredEvent.category?.name || 'Event'}
                                            </p>
                                            <h3 className="text-lg font-bold line-clamp-1 mb-2" style={{ color: 'var(--text-primary)' }}>
                                                {featuredEvent.title}
                                            </h3>
                                            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar size={14} />
                                                    {new Date(featuredEvent.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </span>
                                                <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                                    {formatPrice(featuredEvent)}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                ) : (
                                    <EventCardSkeleton />
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* ── Main Discovery Section ── */}
            <section className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
                {/* Category Pills + Sort */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
                        {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            const isActive = (!categoryQuery && cat.name === 'Semua') || categoryQuery === cat.name;
                            return (
                                <button
                                    key={cat.name}
                                    onClick={() => handleCategoryClick(cat.name)}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold shrink-0 border cursor-pointer"
                                    style={{
                                        backgroundColor: isActive ? 'var(--color-primary)' : 'var(--bg-surface)',
                                        borderColor: isActive ? 'var(--color-primary)' : 'var(--border-color)',
                                        color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                                    }}
                                >
                                    <Icon size={14} />
                                    <span>{cat.name}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Urutkan:</span>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold border outline-none cursor-pointer"
                            style={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-color)',
                                color: 'var(--text-primary)',
                            }}
                        >
                            <option value="latest">Terbaru</option>
                            <option value="date_asc">Tanggal Terdekat</option>
                            <option value="price_asc">Harga Terendah</option>
                        </select>
                    </div>
                </div>

                {/* Section Heading */}
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                            {searchQuery
                                ? `Hasil pencarian "${searchQuery}"`
                                : categoryQuery
                                    ? `Kategori: ${categoryQuery}`
                                    : 'Jelajahi Event'}
                        </h2>
                        <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                            {loading ? 'Memuat daftar event...' : `${sortedEvents.length} event tersedia`}
                        </p>
                    </div>
                    {(searchQuery || categoryQuery) && (
                        <button
                            onClick={() => navigate('/')}
                            className="text-xs font-semibold hover:underline cursor-pointer"
                            style={{ color: 'var(--color-primary)' }}
                        >
                            Reset Filter
                        </button>
                    )}
                </div>

                {/* Event Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((n) => <EventCardSkeleton key={n} />)}
                    </div>
                ) : sortedEvents.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {sortedEvents.map((event) => (
                            <Link
                                key={event.id}
                                to={`/events/${event.slug}`}
                                className="group rounded-2xl overflow-hidden border flex flex-col transition-transform duration-200 hover:-translate-y-1"
                                style={{
                                    backgroundColor: 'var(--bg-surface)',
                                    borderColor: 'var(--border-soft)',
                                    boxShadow: 'var(--shadow-sm)',
                                }}
                            >
                                <div className="aspect-[16/10] w-full overflow-hidden relative" style={{ backgroundColor: 'var(--bg-muted)' }}>
                                    {event.poster ? (
                                        <img
                                            src={renderPoster(event.poster)}
                                            alt={event.title}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <Ticket size={36} style={{ color: 'var(--text-muted)' }} />
                                        </div>
                                    )}
                                    {event.category?.name && (
                                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold backdrop-blur-md"
                                            style={{ backgroundColor: 'var(--bg-surface-80)', color: 'var(--text-primary)' }}>
                                            {event.category.name}
                                        </span>
                                    )}
                                </div>

                                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                    <div>
                                        <h3 className="text-base font-bold line-clamp-2 mb-2 group-hover:text-[var(--color-primary)]"
                                            style={{ color: 'var(--text-primary)' }}>
                                            {event.title}
                                        </h3>
                                        <div className="space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                            <p className="flex items-center gap-1.5">
                                                <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
                                                <span>{new Date(event.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                            </p>
                                            <p className="flex items-center gap-1.5 line-clamp-1">
                                                <MapPin size={14} style={{ color: 'var(--color-primary)' }} />
                                                <span className="truncate">{event.location}</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-softer)' }}>
                                        <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                                            {formatPrice(event)}
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                                            <span>Lihat Detail</span>
                                            <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border p-12 text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <Ticket size={40} className="mx-auto mb-3" style={{ color: 'var(--text-muted)' }} />
                        <h3 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Event tidak ditemukan</h3>
                        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                            Coba ubah kata kunci pencarian atau pilih kategori lain.
                        </p>
                        <button
                            onClick={() => navigate('/')}
                            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            Lihat Semua Event
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
