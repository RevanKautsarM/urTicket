import { useState, useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import ticketService from '../../services/ticketService';
import DynamicTicketQR from '../../components/DynamicTicketQR';
import analyticsService from '../../services/analyticsService';
import publicService from '../../services/publicService';
import {
    Ticket as TicketIcon, Calendar, MapPin, RotateCcw, Crown, Star, Zap,
    Clock, Flame, ChevronRight, ChevronLeft, Search, Navigation
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

// ─────────────────────────────────────────────
// QR Code Image Component
// ─────────────────────────────────────────────
function QrCodeImage({ ticketNumber, active }) {
    const [blobUrl, setBlobUrl] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let isMounted = true;
        let currentUrl = null;

        const fetchQr = () => {
            api.get(`/tickets/${ticketNumber}/qr?t=${Date.now()}`, { responseType: 'blob' })
                .then(res => {
                    if (!isMounted) return;
                    const newUrl = URL.createObjectURL(new Blob([res.data], { type: 'image/svg+xml' }));
                    if (currentUrl) URL.revokeObjectURL(currentUrl);
                    currentUrl = newUrl;
                    setBlobUrl(newUrl);
                    setError(false);
                })
                .catch(() => {
                    if (isMounted) setError(true);
                });
        };

        fetchQr();

        let intervalId;
        if (active) {
            intervalId = setInterval(fetchQr, 30000);
        }

        return () => {
            isMounted = false;
            if (intervalId) clearInterval(intervalId);
            if (currentUrl) URL.revokeObjectURL(currentUrl);
        };
    }, [ticketNumber, active]);

    if (error) return <div className="w-32 h-32 flex items-center justify-center bg-[var(--bg-muted)] rounded text-xs text-[var(--text-secondary)] text-center">QR tidak tersedia</div>;
    if (!blobUrl) return <div className="w-32 h-32 flex items-center justify-center bg-[var(--bg-muted)] rounded"><div className="w-8 h-8 border-2 border-gray-300 border-t-[var(--color-primary)] rounded-full animate-spin"></div></div>;

    return (
        <img
            src={blobUrl}
            alt="QR Code"
            className={`w-32 h-32 object-contain ${!active ? 'opacity-30 grayscale' : ''}`}
        />
    );
}

// ─────────────────────────────────────────────
// Ticket Tier Styling Helper
// ─────────────────────────────────────────────
function getTicketTierStyle(tierName) {
    if (!tierName) return {
        border: 'border-[var(--border-soft)]',
        bg: 'from-gray-800 to-gray-900',
        badge: 'bg-[var(--bg-muted)]/50 text-[var(--text-primary)] border-[var(--border-strong)]/30',
        icon: TicketIcon,
    };

    const name = tierName.toLowerCase();
    if (name.includes('vip')) return {
        border: 'border-yellow-500/50 shadow-yellow-500/5',
        bg: 'from-gray-800 via-gray-900 to-yellow-950/20',
        badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
        icon: Crown,
    };
    if (name.includes('premium')) return {
        border: 'border-purple-500/50 shadow-purple-500/5',
        bg: 'from-gray-800 via-gray-900 to-purple-950/20',
        badge: 'bg-[var(--color-primary)] text-white/20 text-purple-300 border-[var(--color-primary)]',
        icon: Star,
    };
    if (name.includes('early')) return {
        border: 'border-green-500/50 shadow-green-500/5',
        bg: 'from-gray-800 via-gray-900 to-green-950/20',
        badge: 'bg-green-500/20 text-green-300 border-green-500/30',
        icon: Zap,
    };
    return {
        border: 'border-[var(--border-soft)]',
        bg: 'from-gray-800 to-gray-900',
        badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        icon: TicketIcon,
    };
}

// ─────────────────────────────────────────────
// Event Card (for discovery sections)
// ─────────────────────────────────────────────
function EventCard({ event, badge }) {
    const totalQuota = event.tiers && event.tiers.length > 0 
        ? event.tiers.reduce((sum, tier) => sum + tier.quota, 0)
        : event.quota;

    const rawPrice = event.tiers && event.tiers.length > 0
        ? Math.min(...event.tiers.map(t => t.price))
        : event.price;

    const minPrice = rawPrice
        ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(rawPrice)
        : 'Gratis';

    const formattedDate = new Date(event.date).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric'
    });

    return (
        <Link
            to={`/events/${event.slug}`}
            className="group flex-shrink-0 w-64 rounded-2xl overflow-hidden hover:border-[var(--color-primary)]/50 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 hover:-translate-y-1 flex flex-col"
            style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-soft)' }}
        >
            <div className="relative h-36 overflow-hidden" style={{ backgroundColor: 'var(--bg-base)' }}>
                {event.poster ? (
                    <img
                        src={event.poster?.startsWith('http') ? event.poster : `http://localhost:8000/storage/${event.poster}`}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <TicketIcon size={32} className="text-[var(--text-secondary)]" />
                    </div>
                )}
                <div className="absolute top-2 left-2 bg-[var(--color-primary)]/90 backdrop-blur text-[var(--text-primary)] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {event.category?.name || 'Umum'}
                </div>
                {badge && (
                    <div className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.className}`}>
                        {badge.label}
                    </div>
                )}
            </div>

            <div className="p-4 flex flex-col flex-grow">
                <h3 className="text-sm font-bold line-clamp-2 mb-2 leading-snug" style={{ color: 'var(--text-primary)' }}>{event.title}</h3>
                <div className="space-y-1 mb-3">
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <Calendar size={11} className="text-[var(--color-primary)] shrink-0" />
                        <span>{formattedDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <MapPin size={11} className="text-[var(--color-primary)] shrink-0" />
                        <span className="line-clamp-1">{event.location}</span>
                    </div>
                </div>
                <div className="mt-auto pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-color)' }}>
                    <span className="text-sm font-bold text-white">{minPrice}</span>
                    <span className="text-[10px] text-[var(--text-muted)] group-hover:text-[var(--color-primary)] transition-colors font-medium">Lihat →</span>
                </div>
            </div>
        </Link>
    );
}

// ─────────────────────────────────────────────
// Section Header
// ─────────────────────────────────────────────
function SectionHeader({ icon: Icon, title, subtitle, iconBg, iconColor, linkTo }) {
    return (
        <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
                    <Icon size={20} className={iconColor} />
                </div>
                <div>
                    <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{title}</h2>
                    {subtitle && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>}
                </div>
            </div>
            {linkTo && (
                <Link to={linkTo} className="flex items-center gap-1 text-xs text-[var(--color-primary)] hover:text-[var(--color-primary)] font-semibold transition-colors">
                    Lihat Semua <ChevronRight size={14} />
                </Link>
            )}
        </div>
    );
}

// ─────────────────────────────────────────────
// Horizontal Scroll Row
// ─────────────────────────────────────────────
function HorizontalScrollRow({ events, badge }) {
    const scrollRef = useRef(null);

    const scroll = (dir) => {
        if (scrollRef.current) {
            scrollRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
        }
    };

    if (!events.length) {
        return <p className="text-[var(--text-muted)] text-sm py-6 text-center">Tidak ada event tersedia.</p>;
    }

    return (
        <div className="relative">
            <button
                onClick={() => scroll(-1)}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-8 h-8 bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)] transition-all shadow-lg"
            >
                <ChevronLeft size={16} />
            </button>
            <button
                onClick={() => scroll(1)}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-8 h-8 bg-[var(--bg-surface)] border border-[var(--border-soft)] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--color-primary)] transition-all shadow-lg"
            >
                <ChevronRight size={16} />
            </button>
            <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto pb-2 px-1"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
                {events.map(event => (
                    <EventCard key={event.id} event={event} badge={badge} />
                ))}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────
// Skeleton Loader
// ─────────────────────────────────────────────
function SkeletonRow() {
    return (
        <div className="flex gap-4 overflow-hidden pb-2">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="flex-shrink-0 w-64 rounded-2xl overflow-hidden animate-pulse"
                    style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-soft)' }}>
                    <div className="h-36" style={{ backgroundColor: 'var(--bg-muted)' }}></div>
                    <div className="p-4 space-y-2">
                        <div className="h-4 rounded w-3/4" style={{ backgroundColor: 'var(--bg-muted)' }}></div>
                        <div className="h-3 rounded w-1/2" style={{ backgroundColor: 'var(--bg-muted)' }}></div>
                        <div className="h-3 rounded w-2/3" style={{ backgroundColor: 'var(--bg-muted)' }}></div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ─────────────────────────────────────────────
// Main Dashboard Component
// ─────────────────────────────────────────────
export default function UserDashboard() {
    const { user } = useAuth();
    const location = useLocation();

    const [tickets, setTickets] = useState([]);
    const [ticketsLoading, setTicketsLoading] = useState(true);
    const [successMessage, setSuccessMessage] = useState(location.state?.message || '');
    const [resetting, setResetting] = useState(false);

    const [latestEvents, setLatestEvents] = useState([]);
    const [popularEvents, setPopularEvents] = useState([]);
    const [nearbyEvents, setNearbyEvents] = useState([]);
    const [nearbyLocations, setNearbyLocations] = useState([]);
    const [nearbyLocation, setNearbyLocation] = useState(() => localStorage.getItem('preferred_location') || '');
    const [discoveryLoading, setDiscoveryLoading] = useState(true);

    const fetchTickets = () => {
        setTicketsLoading(true);
        ticketService.getTickets()
            .then(res => setTickets(res.data.tickets))
            .catch(err => console.error(err))
            .finally(() => setTicketsLoading(false));
    };

    const fetchDiscovery = async (loc = nearbyLocation) => {
        setDiscoveryLoading(true);
        try {
            const [latestRes, popularRes, nearbyRes] = await Promise.all([
                publicService.getLatestEvents(),
                publicService.getPopularEvents(),
                publicService.getNearbyEvents(loc),
            ]);
            setLatestEvents(latestRes.data.events);
            setPopularEvents(popularRes.data.events);
            setNearbyEvents(nearbyRes.data.events);
            setNearbyLocations(nearbyRes.data.locations || []);
        } catch (err) {
            console.error(err);
        } finally {
            setDiscoveryLoading(false);
        }
    };

    const handleLocationChange = async (loc) => {
        setNearbyLocation(loc);
        localStorage.setItem('preferred_location', loc);
        try {
            const res = await publicService.getNearbyEvents(loc);
            setNearbyEvents(res.data.events);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchTickets();
        fetchDiscovery();

        if (successMessage) {
            const timer = setTimeout(() => setSuccessMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleResetDemo = async () => {
        if (!window.confirm('Apakah Anda yakin ingin mereset semua data transaksi & pembelian ke setelan awal demo?')) return;
        setResetting(true);
        try {
            await analyticsService.resetDemo();
            alert('Data transaksi demo berhasil direset!');
            fetchTickets();
        } catch (error) {
            console.error(error);
            alert('Gagal mereset data demo.');
        } finally {
            setResetting(false);
        }
    };

    const activeTickets = tickets.filter(t => t.status === 'active');
    const usedTickets = tickets.filter(t => t.status !== 'active');

    return (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-10">

            {/* ── Success Message ── */}
            {successMessage && (
                <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <span className="font-medium">{successMessage}</span>
                </div>
            )}

            {/* ── HERO WELCOME ── */}
            <div className="relative rounded-3xl p-6 sm:p-8 overflow-hidden shadow-xl"
                style={{
                    background: 'linear-gradient(135deg, var(--bg-surface) 0%, color-mix(in srgb, #7c3aed 10%, var(--bg-surface)) 100%)',
                    border: '1px solid var(--border-soft)'
                }}>
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-[var(--color-primary)] text-white/20 rounded-full blur-3xl pointer-events-none"></div>
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-pink-500/10 rounded-full blur-3xl pointer-events-none"></div>

                <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        {user?.avatar ? (
                            <img src={user.avatar} alt={user.name} className="w-14 h-14 rounded-2xl object-cover ring-2 ring-purple-500/40 shadow-lg" />
                        ) : (
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-[var(--text-primary)] text-2xl font-bold shadow-lg shadow-[var(--color-primary)]/25">
                                {user?.name?.charAt(0).toUpperCase()}
                            </div>
                        )}
                        <div>
                            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Selamat datang kembali 👋</p>
                            <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{user?.name}</h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex gap-3">
                            <div className="border rounded-xl px-4 py-2.5 text-center min-w-[70px]" style={{ backgroundColor: 'var(--bg-muted-50)', borderColor: 'var(--border-softer)' }}>
                                <p className="text-xl font-bold text-[var(--color-primary)]">{activeTickets.length}</p>
                                <p className="text-[10px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Aktif</p>
                            </div>
                            <div className="border rounded-xl px-4 py-2.5 text-center min-w-[70px]" style={{ backgroundColor: 'var(--bg-muted-50)', borderColor: 'var(--border-softer)' }}>
                                <p className="text-xl font-bold" style={{ color: 'var(--text-secondary)' }}>{usedTickets.length}</p>
                                <p className="text-[10px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>Terpakai</p>
                            </div>
                        </div>
                        
                    </div>
                </div>
            </div>

            {/* ── EVENT TERBARU ── */}
            <div>
                <SectionHeader
                    icon={Clock}
                    title="Event Terbaru"
                    subtitle="Baru saja ditambahkan"
                    iconBg="bg-red-500/20"
                    iconColor="text-red-500"
                    linkTo="/"
                />
                {discoveryLoading ? <SkeletonRow /> : (
                    <HorizontalScrollRow
                        events={latestEvents}
                        badge={{ label: '🆕 Baru', className: 'bg-blue-500 text-white' }}
                    />
                )}
            </div>

            {/* ── EVENT TERPOPULER ── */}
            <div>
                <SectionHeader
                    icon={Flame}
                    title="Event Terpopuler"
                    subtitle="Paling banyak diminati"
                    iconBg="bg-orange-500/15"
                    iconColor="text-orange-500"
                    linkTo="/"
                />
                {discoveryLoading ? <SkeletonRow /> : (
                    <HorizontalScrollRow
                        events={popularEvents}
                        badge={{ label: '🔥 Hot', className: 'bg-orange-500 text-white shadow-sm shadow-orange-500/50' }}
                    />
                )}
            </div>

            {/* ── UPCOMING DI AREA TERDEKAT ── */}
            <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-green-500/15 flex items-center justify-center">
                            <Navigation size={20} className="text-green-500" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Upcoming di Area Terdekat</h2>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Event mendatang berdasarkan lokasimu</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Search size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                        <select
                            value={nearbyLocation}
                            onChange={(e) => handleLocationChange(e.target.value)}
                            className="border text-sm rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500/50 transition-all min-w-[160px]"
                            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-soft)', color: 'var(--text-primary)' }}
                        >
                            <option value="">Semua Lokasi</option>
                            {nearbyLocations.map((loc, idx) => (
                                <option key={idx} value={loc}>{loc}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {discoveryLoading ? <SkeletonRow /> : nearbyEvents.length === 0 ? (
                    <div className="border rounded-2xl py-10 text-center" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <Navigation size={32} style={{ color: 'var(--text-muted)' }} className="mx-auto mb-3" />
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Tidak ada event mendatang di area ini.</p>
                        <button onClick={() => handleLocationChange('')} className="mt-3 text-xs text-green-500 hover:underline cursor-pointer">
                            Tampilkan semua area
                        </button>
                    </div>
                ) : (
                    <HorizontalScrollRow
                        events={nearbyEvents}
                        badge={{ label: '📍 Dekat', className: 'bg-green-500 text-white shadow-sm shadow-green-500/50' }}
                    />
                )}
            </div>

            {/* ── TIKET SAYA ── */}
            <div>
                <SectionHeader
                    icon={TicketIcon}
                    title="Tiket Saya"
                    subtitle={`${tickets.length} tiket ditemukan`}
                    iconBg="bg-red-500/20"
                    iconColor="text-red-500"
                />

                {ticketsLoading ? (
                    <div className="flex items-center justify-center py-16" style={{ color: 'var(--text-muted)' }}>
                        <div className="w-8 h-8 border-2 border-t-[var(--color-primary)] rounded-full animate-spin mr-3" style={{ borderColor: 'var(--border-soft) var(--border-soft) var(--border-soft) #a855f7' }}></div>
                        Memuat tiket...
                    </div>
                ) : tickets.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl border" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: 'var(--bg-muted)' }}>
                            <TicketIcon size={32} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Belum ada tiket</h3>
                        <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>Anda belum membeli tiket apa pun.</p>
                        <Link to="/" className="px-6 py-3 rounded-xl bg-[var(--color-primary)] hover:opacity-90 text-white font-semibold transition-colors shadow-lg shadow-[var(--color-primary)]/25 inline-block">
                            Jelajahi Event
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {tickets.map(ticket => {
                            const tierName = ticket.order?.tier?.name;
                            const style = getTicketTierStyle(tierName);
                            const Icon = style.icon;

                            return (
                                <div key={ticket.id} className={`bg-gradient-to-br ${style.bg} rounded-3xl overflow-hidden border ${style.border} shadow-xl relative group transition-all duration-300 hover:-translate-y-1`}>
                                    <div className="absolute top-[60%] -left-3 w-6 h-6 rounded-full z-10" style={{ backgroundColor: 'var(--bg-base)' }}></div>
                                    <div className="absolute top-[60%] -right-3 w-6 h-6 rounded-full z-10" style={{ backgroundColor: 'var(--bg-base)' }}></div>

                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <h3 className="text-lg font-bold text-[var(--text-primary)] line-clamp-2 pr-4 leading-snug drop-shadow-sm">{ticket.order?.event?.title}</h3>
                                            <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-md tracking-wider shrink-0 shadow-sm ${
                                                ticket.status === 'active' ? 'bg-green-500 text-[var(--text-primary)]' : 'bg-gray-500 text-[var(--text-primary)]'
                                            }`}>
                                                {ticket.status === 'active' ? 'Valid' : 'Used'}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {tierName && (
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold ${style.badge}`}>
                                                    <Icon size={12} />
                                                    {tierName}
                                                </span>
                                            )}
                                            {ticket.seat_code && (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-extrabold bg-emerald-500/20 text-emerald-300 border-emerald-500/30 backdrop-blur-sm">
                                                    💺 Kursi: {ticket.seat_code}
                                                </span>
                                            )}
                                        </div>

                                        <div className="space-y-2.5">
                                            <div className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
                                                <Calendar size={15} className="text-purple-300 shrink-0 mt-0.5" />
                                                <span className="drop-shadow-sm">
                                                    {new Date(ticket.order?.event?.date).toLocaleDateString('id-ID', {
                                                        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
                                                    })}
                                                </span>
                                            </div>
                                            <div className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
                                                <MapPin size={15} className="text-purple-300 shrink-0 mt-0.5" />
                                                <span className="line-clamp-1 drop-shadow-sm">{ticket.order?.event?.location}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-dashed border-white/20 mx-2"></div>

                                    <div className="px-6 py-5 bg-white flex flex-col items-center justify-center relative z-0">
                                        <div className="p-2 bg-white rounded-xl shadow-sm border border-[var(--border-softer)]">
                                            <DynamicTicketQR ticket={ticket} active={ticket.status === 'active'} />
                                        </div>
                                        <p className="mt-3 text-xs font-mono font-bold text-[var(--text-muted)] tracking-widest">{ticket.ticket_number}</p>
                                    </div>

                                    {ticket.status !== 'active' && (
                                        <div className="absolute inset-0 bg-[var(--bg-base)]/70 backdrop-blur-[2px] flex items-center justify-center z-20">
                                            <div className="transform -rotate-12 border-4 border-red-500 text-red-500 text-2xl font-black px-6 py-2 uppercase tracking-widest rounded-lg shadow-2xl bg-[var(--bg-base)]/50">
                                                Used
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}


