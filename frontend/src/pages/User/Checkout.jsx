import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import publicService from '../../services/publicService';
import orderService from '../../services/orderService';
import api from '../../services/api';
import { ArrowLeft, CreditCard, Crown, Star, Zap, Ticket, Minus, Plus, MapPin, Calendar } from 'lucide-react';

const TIER_STYLES = {
    vip:       { gradient: 'from-yellow-500 to-amber-400', color: '#f59e0b', icon: Crown,  bg: 'rgba(245,158,11,0.15)' },
    premium:   { gradient: 'from-purple-500 to-pink-400',  color: '#a855f7', icon: Star,   bg: 'rgba(168,85,247,0.15)' },
    early_bird:{ gradient: 'from-green-500 to-emerald-400',color: '#10b981', icon: Zap,    bg: 'rgba(16,185,129,0.15)' },
    default:   { gradient: 'from-blue-500 to-cyan-400',    color: '#3b82f6', icon: Ticket, bg: 'rgba(59,130,246,0.15)' },
};

function getTierStyle(tierName = '') {
    const lower = tierName.toLowerCase();
    if (lower.includes('vip'))     return TIER_STYLES.vip;
    if (lower.includes('premium')) return TIER_STYLES.premium;
    if (lower.includes('early'))   return TIER_STYLES.early_bird;
    return TIER_STYLES.default;
}

// ─── Seat Map Visual Component ────────────────────────────────────────────────
function VenueSeatMap({ eventId, eventTiers, onSeatsSelected, onHasSeats, maxSeats }) {
    const [seats, setSeats]             = useState([]);
    const [loading, setLoading]         = useState(true);
    const [fetchError, setFetchError]   = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [hasSeatData, setHasSeatData] = useState(false);

    const fetchSeats = useCallback(() => {
        if (!eventId) return;
        setLoading(true);
        setFetchError('');
        api.get(`/events/${eventId}/seats`)
            .then(res => {
                const fetchedSeats = res.data.seats || [];
                const hasSeats = res.data.has_seats || fetchedSeats.length > 0;
                setSeats(fetchedSeats);
                setHasSeatData(hasSeats);
                if (onHasSeats) onHasSeats(hasSeats);
            })
            .catch(() => {
                setFetchError('Gagal memuat denah kursi. Silakan muat ulang halaman.');
                if (onHasSeats) onHasSeats(false);
            })
            .finally(() => setLoading(false));
    }, [eventId, onHasSeats]);

    useEffect(() => { fetchSeats(); }, [fetchSeats]);

    // Adjust selected seats if ticket quantity (maxSeats) is reduced
    useEffect(() => {
        if (selectedIds.length > maxSeats) {
            const trimmed = selectedIds.slice(0, maxSeats);
            setSelectedIds(trimmed);
            const selectedObjs = seats.filter(s => trimmed.includes(s.id));
            if (onSeatsSelected) onSeatsSelected(selectedObjs);
        }
    }, [maxSeats, selectedIds, seats, onSeatsSelected]);

    // Group seats by row
    const rows = {};
    seats.forEach(s => {
        if (!rows[s.row_code]) rows[s.row_code] = [];
        rows[s.row_code].push(s);
    });

    const handleClick = (seat) => {
        const actualStatus = seat.computed_status || seat.status;
        if (actualStatus === 'booked') return;

        const isSelected = selectedIds.includes(seat.id);
        let nextIds;

        if (isSelected) {
            nextIds = selectedIds.filter(id => id !== seat.id);
        } else {
            if (selectedIds.length >= maxSeats) {
                alert(`Maksimal ${maxSeats} kursi sesuai jumlah tiket yang dipilih.`);
                return;
            }
            nextIds = [...selectedIds, seat.id];
        }

        setSelectedIds(nextIds);
        const selectedObjs = seats.filter(s => nextIds.includes(s.id));
        if (onSeatsSelected) onSeatsSelected(selectedObjs);
    };

    if (loading) return (
        <div className="rounded-2xl p-10 text-center" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-soft)' }}>
            <div className="animate-pulse text-3xl mb-3">🎭</div>
            <p style={{ color: 'var(--text-muted)' }}>Memuat denah kursi...</p>
        </div>
    );

    if (fetchError) return (
        <div className="rounded-2xl p-6 text-center" style={{ backgroundColor: 'rgba(231,76,60,0.1)', border: '1px solid var(--color-primary)', color: 'var(--color-primary)' }}>
            <p className="font-semibold">⚠️ {fetchError}</p>
        </div>
    );

    if (!hasSeatData) return null;

    const tierColors = {};
    eventTiers.forEach(t => { tierColors[t.id] = getTierStyle(t.name); });

    const rowKeys = Object.keys(rows).sort();
    const remaining = maxSeats - selectedIds.length;

    return (
        <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ border: '1px solid var(--border-soft)' }}>
            {/* Header */}
            <div className="px-6 py-4" style={{ background: 'linear-gradient(135deg, var(--color-primary) 0%, #7c0000 100%)' }}>
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    💺 Pilih Tempat Duduk
                </h3>
                <p className="text-white/70 text-sm mt-1">
                    Pilih {maxSeats} kursi sesuai jumlah tiket Anda.
                </p>
            </div>

            {/* Stage Visual */}
            <div className="px-6 pt-6 pb-2" style={{ backgroundColor: 'var(--bg-surface)' }}>
                <div className="relative mb-6">
                    <div className="w-3/4 mx-auto h-12 rounded-xl flex items-center justify-center text-sm font-bold tracking-widest text-white shadow-lg"
                        style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)', border: '2px solid rgba(255,255,255,0.1)' }}>
                        🎤  S T A G E
                    </div>
                    <div className="absolute inset-x-1/4 bottom-0 h-4 blur-lg opacity-30" style={{ backgroundColor: '#60a5fa' }} />
                </div>

                {/* Status Legend: Available | Selected | Sold */}
                <div className="flex flex-wrap justify-center gap-2 mb-5 text-xs">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border"
                        style={{ backgroundColor: 'rgba(59,130,246,0.15)', borderColor: '#3b82f6', color: '#3b82f6' }}>
                        <div className="w-2.5 h-2.5 rounded-sm bg-blue-500" />
                        Available
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border"
                        style={{ backgroundColor: 'rgba(231,76,60,0.2)', borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>
                        <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--color-primary)' }} />
                        Selected
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border"
                        style={{ backgroundColor: 'rgba(107,114,128,0.1)', borderColor: '#6b7280', color: '#6b7280' }}>
                        <div className="w-2.5 h-2.5 rounded-sm bg-gray-500" />
                        Sold
                    </div>
                </div>

                {/* Seat Grid */}
                <div className="space-y-3 pb-6 overflow-x-auto">
                    {rowKeys.map(rowKey => {
                        const rowSeats = rows[rowKey].sort((a, b) => a.seat_number - b.seat_number);
                        return (
                            <div key={rowKey} className="flex items-center justify-center gap-2">
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
                                    style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-secondary)' }}>
                                    {rowKey}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {rowSeats.map(seat => {
                                        const isSelected   = selectedIds.includes(seat.id);
                                        const actualStatus = seat.computed_status || seat.status;
                                        const isSold       = actualStatus === 'booked';
                                        const tierStyle    = tierColors[seat.ticket_tier_id] || TIER_STYLES.default;

                                        let bg, border, cursor, title, textColor;
                                        if (isSelected) {
                                            bg = 'var(--color-primary)'; border = 'var(--color-primary)';
                                            cursor = 'pointer'; textColor = '#fff';
                                            title = `Dipilih: ${seat.seat_code}`;
                                        } else if (isSold) {
                                            bg = 'rgba(107,114,128,0.3)'; border = 'rgba(107,114,128,0.4)';
                                            cursor = 'not-allowed'; textColor = '#6b7280';
                                            title = `Sold: ${seat.seat_code}`;
                                        } else {
                                            bg = tierStyle.bg; border = tierStyle.color;
                                            cursor = 'pointer'; textColor = tierStyle.color;
                                            title = `Available: ${seat.seat_code}`;
                                        }

                                        return (
                                            <button
                                                key={seat.id}
                                                type="button"
                                                title={title}
                                                onClick={() => handleClick(seat)}
                                                disabled={isSold}
                                                className="w-10 h-10 rounded-lg text-xs font-bold transition-all duration-150 relative"
                                                style={{
                                                    backgroundColor: bg,
                                                    border: `2px solid ${border}`,
                                                    cursor,
                                                    color: textColor,
                                                    boxShadow: isSelected ? `0 0 12px ${bg}80` : 'none',
                                                    transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                                                }}
                                            >
                                                {seat.seat_code || `${rowKey}${seat.seat_number}`}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Selection status message */}
                <div className="mx-0 mb-4 p-3 rounded-xl text-sm font-medium text-center"
                    style={{
                        backgroundColor: remaining === 0 ? 'rgba(16,185,129,0.1)' : 'rgba(231,76,60,0.1)',
                        border: `1px solid ${remaining === 0 ? '#10b981' : 'var(--color-primary)'}`,
                        color: remaining === 0 ? '#10b981' : 'var(--color-primary)'
                    }}>
                    {selectedIds.length === 0
                        ? 'Silakan pilih kursi'
                        : remaining > 0
                            ? `Silakan pilih ${remaining} kursi lagi (Dipilih: ${seats.filter(s => selectedIds.includes(s.id)).map(s => s.seat_code).join(', ')})`
                            : `✅ Kursi dipilih: ${seats.filter(s => selectedIds.includes(s.id)).map(s => s.seat_code).join(', ')}`
                    }
                </div>
            </div>
        </div>
    );
}

// ─── Main Checkout Page ───────────────────────────────────────────────────────
export default function Checkout() {
    const { user } = useAuth();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const tierId = searchParams.get('tier');
    const navigate = useNavigate();

    const [event, setEvent]               = useState(null);
    const [selectedTier, setSelectedTier] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [hasSeats, setHasSeats]         = useState(false);
    const [quantity, setQuantity]         = useState(1);
    const [loading, setLoading]           = useState(true);
    const [processing, setProcessing]     = useState(false);
    const [error, setError]               = useState('');

    useEffect(() => {
        publicService.getEvents()
            .then(res => {
                const found = res.data.events.find(e => e.id.toString() === id);
                if (found) {
                    setEvent(found);
                    if (tierId && found.tiers) {
                        const tier = found.tiers.find(t => t.id.toString() === tierId);
                        if (tier) setSelectedTier(tier);
                    } else if (found.tiers && found.tiers.length > 0) {
                        setSelectedTier(found.tiers[0]);
                    }
                } else {
                    setError('Event tidak ditemukan');
                }
            })
            .catch(() => setError('Gagal mengambil data event'))
            .finally(() => setLoading(false));
    }, [id, tierId]);

    const handleSeatsSelected = (seats) => {
        setSelectedSeats(seats);
        if (seats.length > 0) setQuantity(seats.length);
    };

    const handleCheckout = async () => {
        setProcessing(true); setError('');
        try {
            const payload = { event_id: event.id, quantity: selectedSeats.length > 0 ? selectedSeats.length : quantity };
            if (selectedSeats.length > 0) {
                payload.seat_ids = selectedSeats.map(s => s.id);
            } else if (selectedTier) {
                payload.ticket_tier_id = selectedTier.id;
            }
            const res = await orderService.checkout(payload);
            navigate(`/payment/${res.data.order_number}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Terjadi kesalahan saat memproses pesanan.');
        } finally { setProcessing(false); }
    };

    if (loading) return <div className="text-center py-20" style={{ color: 'var(--text-primary)' }}>Memuat data checkout...</div>;
    if (!event)  return <div className="text-center py-20" style={{ color: 'var(--color-primary)' }}>{error}</div>;

    if (user?.role === 'organizer') {
        return (
            <div className="max-w-4xl mx-auto px-4 py-20 text-center">
                <h1 className="text-2xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Akses Ditolak</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Organizer tidak dapat melakukan pembelian tiket baru.</p>
                <button onClick={() => navigate(-1)} className="mt-6 px-6 py-2 rounded-xl text-white font-bold" style={{ backgroundColor: 'var(--color-primary)' }}>
                    Kembali
                </button>
            </div>
        );
    }

    const hasTiers   = event.tiers && event.tiers.length > 0;
    const posterSrc  = event.poster?.startsWith('http') ? event.poster : `http://localhost:8000/storage/${event.poster}`;
    const unitPrice  = selectedSeats.length > 0
        ? (selectedSeats.reduce((s, seat) => s + (seat.tier?.price || selectedTier?.price || event.price || 0), 0) / selectedSeats.length)
        : (selectedTier ? selectedTier.price : (event.price || 0));
    const totalPrice = selectedSeats.length > 0
        ? selectedSeats.reduce((s, seat) => s + (seat.tier?.price || selectedTier?.price || event.price || 0), 0)
        : unitPrice * quantity;
    const maxQty     = Math.min(selectedTier ? selectedTier.quota : (event.quota || 10), 2);
    const tierStyle  = selectedTier ? getTierStyle(selectedTier.name) : TIER_STYLES.default;
    const TierIcon   = tierStyle.icon;

    return (
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                style={{ color: 'var(--text-secondary)' }}>
                <ArrowLeft size={18} /> Kembali
            </button>

            <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>Checkout Tiket</h1>

            {/* Event Card */}
            <div className="rounded-2xl overflow-hidden shadow-xl" style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-soft)' }}>
                <div className="flex flex-col md:flex-row">
                    {/* Poster */}
                    <div className="w-full md:w-52 shrink-0">
                        <div className="aspect-[3/4] md:aspect-auto md:h-full bg-[var(--bg-muted)]">
                            {event.poster ? (
                                <img src={posterSrc} alt={event.title} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-52 md:h-full flex items-center justify-center">
                                    <Ticket size={48} style={{ color: 'var(--text-muted)' }} />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 p-6 flex flex-col gap-4">
                        <div>
                            <h2 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{event.title}</h2>
                            <div className="flex flex-wrap gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                                <span className="flex items-center gap-1.5">
                                    <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
                                    {new Date(event.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <MapPin size={14} style={{ color: 'var(--color-primary)' }} />
                                    {event.location}
                                </span>
                            </div>
                        </div>

                        {/* Tier Selector */}
                        {!hasSeats && hasTiers && (
                            <div>
                                <p className="text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Pilih Tipe Tiket:</p>
                                <div className="space-y-2">
                                    {event.tiers.map(tier => {
                                        const s = getTierStyle(tier.name);
                                        const Icon = s.icon;
                                        const isSelected = selectedTier?.id === tier.id;
                                        return (
                                            <button key={tier.id} onClick={() => setSelectedTier(tier)} disabled={tier.quota <= 0}
                                                className="w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left"
                                                style={{
                                                    backgroundColor: isSelected ? s.bg : 'transparent',
                                                    borderColor: isSelected ? s.color : 'var(--border-color)',
                                                    opacity: tier.quota <= 0 ? 0.4 : 1,
                                                    cursor: tier.quota <= 0 ? 'not-allowed' : 'pointer',
                                                }}>
                                                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${s.gradient} flex items-center justify-center shrink-0`}>
                                                    <Icon size={16} className="text-white" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{tier.name}</p>
                                                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Sisa {tier.quota} tiket</p>
                                                </div>
                                                <p className="font-bold text-sm" style={{ color: s.color }}>Rp {tier.price.toLocaleString('id-ID')}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Selected Seats Badge */}
                        {selectedSeats.length > 0 && (
                            <div className="p-3 rounded-xl" style={{ backgroundColor: 'rgba(231,76,60,0.1)', border: '1px solid var(--color-primary)' }}>
                                <p className="text-xs font-bold mb-1.5" style={{ color: 'var(--color-primary)' }}>Kursi Dipilih:</p>
                                <div className="flex flex-wrap gap-2">
                                    {selectedSeats.map(s => (
                                        <span key={s.id} className="px-2.5 py-1 rounded-lg text-xs font-bold border"
                                            style={{ backgroundColor: 'var(--color-primary)', color: '#fff', borderColor: 'var(--color-primary)' }}>
                                            {s.seat_code} — {s.tier?.name || 'Regular'}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Pricing Summary */}
                        <div className="mt-auto pt-4 rounded-xl p-4" style={{ backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-soft)' }}>
                            {selectedSeats.length === 0 && (
                                <>
                                    <div className="flex justify-between text-sm pb-3 mb-3" style={{ borderBottom: '1px solid var(--border-softer)', color: 'var(--text-secondary)' }}>
                                        <span>Harga per tiket</span>
                                        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Rp {unitPrice.toLocaleString('id-ID')}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm pb-3 mb-3" style={{ borderBottom: '1px solid var(--border-softer)', color: 'var(--text-secondary)' }}>
                                        <span>Jumlah Tiket (Maks. {maxQty})</span>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                                                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}>
                                                <Minus size={12} />
                                            </button>
                                            <span className="font-bold w-6 text-center" style={{ color: 'var(--text-primary)' }}>{quantity}</span>
                                            <button onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                                                className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                                                style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-primary)' }}>
                                                <Plus size={12} />
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                            <div className="flex justify-between items-center">
                                <span className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>Total Bayar</span>
                                <span className="text-2xl font-black" style={{ color: 'var(--color-primary)' }}>
                                    Rp {totalPrice.toLocaleString('id-ID')}
                                </span>
                            </div>
                        </div>

                        {error && (
                            <div className="p-3 rounded-xl text-sm" style={{ backgroundColor: 'rgba(231,76,60,0.1)', border: '1px solid var(--color-primary)', color: 'var(--color-primary)' }}>
                                {error}
                            </div>
                        )}

                        <button onClick={handleCheckout} disabled={processing || (hasSeats && selectedSeats.length !== quantity)}
                            className="w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ backgroundColor: 'var(--color-primary)', color: '#fff' }}>
                            <CreditCard size={20} />
                            {processing ? 'Memproses Pesanan...' : hasSeats && selectedSeats.length !== quantity ? `Pilih ${quantity} Kursi` : 'Lanjutkan Pembayaran'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Visual Seat Map */}
            <VenueSeatMap
                eventId={event.id}
                eventTiers={event.tiers || []}
                onSeatsSelected={handleSeatsSelected}
                onHasSeats={setHasSeats}
                maxSeats={quantity}
            />
        </div>
    );
}
