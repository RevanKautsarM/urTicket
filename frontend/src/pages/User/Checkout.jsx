import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import publicService from '../../services/publicService';
import orderService from '../../services/orderService';
import SeatMap from '../../components/SeatMap';
import { ArrowLeft, CreditCard, Crown, Star, Zap, Ticket, Minus, Plus } from 'lucide-react';

const TIER_STYLES = {
    vip: { gradient: 'from-yellow-600 to-amber-500', icon: Crown },
    premium: { gradient: 'from-purple-600 to-pink-500', icon: Star },
    early_bird: { gradient: 'from-green-600 to-emerald-500', icon: Zap },
    default: { gradient: 'from-blue-600 to-cyan-500', icon: Ticket },
};

function getTierStyle(tierName) {
    const lower = tierName.toLowerCase();
    if (lower.includes('vip')) return TIER_STYLES.vip;
    if (lower.includes('premium')) return TIER_STYLES.premium;
    if (lower.includes('early')) return TIER_STYLES.early_bird;
    return TIER_STYLES.default;
}

export default function Checkout() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const tierId = searchParams.get('tier');
    const navigate = useNavigate();
    
    const [event, setEvent] = useState(null);
    const [selectedTier, setSelectedTier] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [hasSeats, setHasSeats] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        publicService.getEvents()
            .then(res => {
                const found = res.data.events.find(e => e.id.toString() === id);
                if (found) {
                    setEvent(found);
                    if (tierId && found.tiers) {
                        const tier = found.tiers.find(t => t.id.toString() === tierId);
                        if (tier) setSelectedTier(tier);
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
        if (seats.length > 0) {
            setQuantity(seats.length);
        }
    };

    const handleCheckout = async () => {
        setProcessing(true);
        setError('');
        
        try {
            const payload = {
                event_id: event.id,
                quantity: selectedSeats.length > 0 ? selectedSeats.length : quantity,
            };
            if (selectedSeats.length > 0) {
                payload.seat_ids = selectedSeats.map(s => s.id);
            } else if (selectedTier) {
                payload.ticket_tier_id = selectedTier.id;
            }

            const res = await orderService.checkout(payload);
            navigate(`/payment/${res.data.order_number}`);
        } catch (err) {
            setError(err.response?.data?.message || 'Terjadi kesalahan saat memproses pesanan.');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) return <div className="text-white text-center py-20">Memuat data checkout...</div>;
    if (!event) return <div className="text-white text-center py-20">{error}</div>;

    const hasTiers = event.tiers && event.tiers.length > 0;
    
    // Calculate total price based on selected seats or standard quantity
    let totalPrice = 0;
    if (selectedSeats.length > 0) {
        totalPrice = selectedSeats.reduce((sum, seat) => {
            const p = seat.tier ? seat.tier.price : (selectedTier ? selectedTier.price : event.price);
            return sum + p;
        }, 0);
    } else {
        const unitPrice = selectedTier ? selectedTier.price : event.price;
        totalPrice = unitPrice * quantity;
    }

    const unitPrice = selectedTier ? selectedTier.price : event.price;
    const maxQty = Math.min(selectedTier ? selectedTier.quota : event.quota, 2);

    const tierStyle = selectedTier ? getTierStyle(selectedTier.name) : null;
    const TierIcon = tierStyle?.icon || Ticket;

    return (
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
            <button onClick={() => navigate(-1)} className="flex items-center text-gray-400 hover:text-white transition-colors">
                <ArrowLeft size={20} className="mr-2" /> Kembali
            </button>

            <h1 className="text-3xl font-bold text-white">Checkout Tiket</h1>

            {/* Interactive Seat Map (Only if event has seats) */}
            <div className="space-y-4">
                {hasSeats && (
                    <>
                        <h3 className="text-xl font-bold text-white flex items-center gap-2">
                            💺 Denah Tempat Duduk (Seat Map)
                        </h3>
                        <p className="text-gray-400 text-sm">
                            Pilih posisi kursi favorit Anda langsung pada denah di bawah ini (Maksimal 2 kursi per pemesanan).
                        </p>
                    </>
                )}
                <SeatMap
                    eventId={event.id}
                    eventTiers={event.tiers || []}
                    selectedTierId={selectedTier?.id}
                    onSelectTier={(tier) => setSelectedTier(tier)}
                    onSeatsSelected={handleSeatsSelected}
                    onHasSeatsChange={(has) => setHasSeats(has)}
                    maxSeats={2}
                />
            </div>

            <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden shadow-xl">
                <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
                    {/* Event Snapshot */}
                    <div className="w-full md:w-1/3">
                        <div className="aspect-[3/4] rounded-xl overflow-hidden bg-gray-900 border border-gray-700">
                            {event.poster ? (
                                <img src={`http://localhost:8000/storage/${event.poster}`} alt={event.title} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">No Poster</div>
                            )}
                        </div>
                    </div>

                    {/* Order Details */}
                    <div className="w-full md:w-2/3 flex flex-col">
                        <h2 className="text-2xl font-bold text-white mb-2">{event.title}</h2>
                        <p className="text-gray-400 text-sm mb-6 flex items-center">
                            {new Date(event.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </p>

                        {/* Selected Seats Badge if selected */}
                        {selectedSeats.length > 0 && (
                            <div className="mb-4 p-3 rounded-xl bg-purple-600/20 border border-purple-500/40">
                                <p className="text-xs text-purple-300 font-semibold mb-1">Kursi Dipilih:</p>
                                <div className="flex flex-wrap gap-2">
                                    {selectedSeats.map(s => (
                                        <span key={s.id} className="px-2.5 py-1 rounded-lg bg-purple-500/30 text-white font-mono text-xs font-bold border border-purple-400/40">
                                            {s.seat_code} ({s.tier?.name || 'Regular'})
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Selected Tier Badge */}
                        {selectedTier && selectedSeats.length === 0 && (
                            <div className={`flex items-center gap-3 mb-4 p-3 rounded-xl bg-gradient-to-r ${tierStyle.gradient} bg-opacity-10`} style={{ background: 'rgba(139, 92, 246, 0.1)' }}>
                                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tierStyle.gradient} flex items-center justify-center`}>
                                    <TierIcon size={18} className="text-white" />
                                </div>
                                <div>
                                    <p className="text-white font-bold">{selectedTier.name}</p>
                                    {selectedTier.description && (
                                        <p className="text-gray-400 text-xs">{selectedTier.description}</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Tier Selector (If no seats exist for this event but it has tiers) */}
                        {!hasSeats && hasTiers && (
                            <div className="mb-6">
                                <p className="text-gray-300 text-sm mb-3 font-medium">Pilih Tipe Tiket:</p>
                                <div className="space-y-2">
                                    {event.tiers.map(tier => {
                                        const style = getTierStyle(tier.name);
                                        const Icon = style.icon;
                                        const isSelected = selectedTier?.id === tier.id;
                                        return (
                                            <button
                                                key={tier.id}
                                                type="button"
                                                onClick={() => setSelectedTier(tier)}
                                                disabled={tier.quota <= 0}
                                                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                                                    isSelected
                                                        ? 'border-purple-500 bg-purple-600/20'
                                                        : tier.quota <= 0
                                                            ? 'border-gray-700 opacity-40 cursor-not-allowed'
                                                            : 'border-gray-600 hover:border-purple-500 cursor-pointer'
                                                }`}
                                            >
                                                <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${style.gradient} flex items-center justify-center shrink-0`}>
                                                    <Icon size={16} className="text-white" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-white font-semibold text-sm">{tier.name}</p>
                                                    <p className="text-gray-500 text-xs">Sisa {tier.quota} tiket</p>
                                                </div>
                                                <p className="text-purple-400 font-bold text-sm">Rp {tier.price.toLocaleString('id-ID')}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="bg-gray-900/50 rounded-xl p-5 border border-gray-700 mb-6">
                            {selectedSeats.length === 0 && (
                                <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-700/50">
                                    <span className="text-gray-300">Harga per tiket</span>
                                    <span className="text-white font-semibold">Rp {unitPrice.toLocaleString('id-ID')}</span>
                                </div>
                            )}

                            {selectedSeats.length === 0 ? (
                                <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-700/50">
                                    <span className="text-gray-300">Jumlah Tiket (Maks. {maxQty})</span>
                                    <div className="flex items-center gap-3">
                                        <button
                                            onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                            className="w-8 h-8 rounded-lg bg-gray-700 hover:bg-gray-600 flex items-center justify-center text-white transition-colors"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="text-white font-bold text-lg w-8 text-center">{quantity}</span>
                                        <button
                                            onClick={() => setQuantity(q => Math.min(maxQty, q + 1))}
                                            className="w-8 h-8 rounded-lg bg-gray-700 hover:bg-gray-600 flex items-center justify-center text-white transition-colors"
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-700/50">
                                    <span className="text-gray-300">Jumlah Kursi</span>
                                    <span className="text-white font-bold">{selectedSeats.length} Kursi</span>
                                </div>
                            )}

                            <div className="flex justify-between items-center">
                                <span className="text-gray-300 font-semibold text-lg">Total Bayar</span>
                                <span className="text-3xl font-bold text-purple-400">Rp {totalPrice.toLocaleString('id-ID')}</span>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        <button 
                            onClick={handleCheckout}
                            disabled={processing}
                            className="mt-auto w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <CreditCard size={20} />
                            {processing ? 'Memproses Pesanan...' : 'Lanjutkan Pembayaran'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
