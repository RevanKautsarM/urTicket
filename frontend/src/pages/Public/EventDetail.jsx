import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import publicService from '../../services/publicService';
import { Calendar, MapPin, Ticket, Tag, Crown, Star, Zap, CheckCircle } from 'lucide-react';

const TIER_STYLES = {
    vip: { gradient: 'from-yellow-600 to-amber-500', icon: Crown, badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
    premium: { gradient: 'from-purple-600 to-pink-500', icon: Star, badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
    early_bird: { gradient: 'from-green-600 to-emerald-500', icon: Zap, badge: 'bg-green-500/20 text-green-300 border-green-500/30' },
    default: { gradient: 'from-blue-600 to-cyan-500', icon: Ticket, badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
};

function getTierStyle(tierName) {
    const lower = tierName.toLowerCase();
    if (lower.includes('vip')) return TIER_STYLES.vip;
    if (lower.includes('premium')) return TIER_STYLES.premium;
    if (lower.includes('early')) return TIER_STYLES.early_bird;
    return TIER_STYLES.default;
}

export default function EventDetail() {
    const { slug } = useParams();
    const [event, setEvent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedTier, setSelectedTier] = useState(null);

    useEffect(() => {
        publicService.getEventDetail(slug)
            .then(res => setEvent(res.data.event))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [slug]);

    if (loading) return <div className="text-[var(--text-primary)] text-center py-20">Memuat detail...</div>;
    if (!event) return <div className="text-[var(--text-primary)] text-center py-20">Event tidak ditemukan.</div>;

    const hasTiers = event.tiers && event.tiers.length > 0;
    const totalQuota = hasTiers
        ? event.tiers.reduce((sum, t) => sum + t.quota, 0)
        : event.quota;
    const isSoldOut = totalQuota <= 0;
    const minPrice = hasTiers
        ? Math.min(...event.tiers.map(t => t.price))
        : event.price;

    return (
        <div className="max-w-5xl mx-auto px-4 py-10">
            <div className="bg-[var(--bg-surface)] rounded-3xl overflow-hidden border border-[var(--border-color)] shadow-2xl">
                {/* Header Image */}
                <div className="w-full h-[400px] bg-[var(--bg-base)] relative">
                    {event.poster ? (
                        <img src={`http://localhost:8000/storage/${event.poster}`} alt={event.title} className="w-full h-full object-cover opacity-80" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">Tanpa Poster</div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-800 via-gray-800/50 to-transparent"></div>
                    
                    {/* Floating Title Content */}
                    <div className="absolute bottom-0 left-0 w-full p-8 md:p-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <span className="inline-block px-3 py-1 bg-purple-500/20 border border-purple-500/30 text-purple-300 rounded-full text-xs font-semibold tracking-wider mb-4">
                                {event.category?.name || 'UMUM'}
                            </span>
                            <h1 className="text-3xl md:text-5xl font-bold text-[var(--text-primary)] mb-2 leading-tight">{event.title}</h1>
                        </div>
                        <div className="bg-[var(--bg-base)]/80 backdrop-blur-md border border-[var(--border-color)] p-4 rounded-2xl min-w-[200px]">
                            <p className="text-[var(--text-secondary)] text-sm mb-1">{hasTiers ? 'Mulai dari' : 'Harga Tiket'}</p>
                            <p className="text-3xl font-bold text-purple-400">Rp {minPrice.toLocaleString('id-ID')}</p>
                        </div>
                    </div>
                </div>

                <div className="p-8 md:p-12 grid grid-cols-1 md:grid-cols-3 gap-12">
                    {/* Left Col - Details */}
                    <div className="md:col-span-2 space-y-8">
                        <section>
                            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                                <Tag size={20} className="text-purple-400" />
                                Deskripsi Event
                            </h3>
                            <div className="text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
                                {event.description}
                            </div>
                        </section>

                        {/* Tier Selection */}
                        {hasTiers && (
                            <section className="pt-6 border-t border-[var(--border-color)]">
                                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                                    <Ticket size={20} className="text-purple-400" />
                                    Pilih Tipe Tiket
                                </h3>
                                <div className="space-y-3">
                                    {event.tiers.map(tier => {
                                        const style = getTierStyle(tier.name);
                                        const TierIcon = style.icon;
                                        const isSelected = selectedTier?.id === tier.id;
                                        const tierSoldOut = tier.quota <= 0;

                                        return (
                                            <button
                                                key={tier.id}
                                                onClick={() => !tierSoldOut && setSelectedTier(tier)}
                                                disabled={tierSoldOut}
                                                className={`w-full text-left p-5 rounded-2xl border-2 transition-all duration-300 ${
                                                    tierSoldOut
                                                        ? 'border-[var(--border-color)] bg-[var(--bg-surface)]/30 opacity-50 cursor-not-allowed'
                                                        : isSelected
                                                            ? 'border-purple-500 bg-purple-600/10 shadow-lg shadow-purple-500/10'
                                                            : 'border-[var(--border-color)] bg-[var(--bg-surface)]/50 hover:border-gray-500 cursor-pointer'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-4">
                                                        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.gradient} flex items-center justify-center`}>
                                                            <TierIcon size={22} className="text-[var(--text-primary)]" />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h4 className="text-[var(--text-primary)] font-bold text-lg">{tier.name}</h4>
                                                                {tierSoldOut && (
                                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-semibold">HABIS</span>
                                                                )}
                                                            </div>
                                                            {tier.description && (
                                                                <p className="text-[var(--text-secondary)] text-sm mt-0.5">{tier.description}</p>
                                                            )}
                                                            <p className="text-[var(--text-muted)] text-xs mt-1">Sisa {tier.quota} tiket</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right flex items-center gap-3">
                                                        <p className="text-xl font-bold text-purple-400">Rp {tier.price.toLocaleString('id-ID')}</p>
                                                        {isSelected && (
                                                            <CheckCircle size={24} className="text-purple-400" />
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        <section className="pt-6 border-t border-[var(--border-color)]">
                            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                                <MapPin size={20} className="text-purple-400" />
                                Lokasi Event
                            </h3>
                            <p className="text-[var(--text-primary)] mb-4">{event.location}</p>
                            <div className="w-full h-80 rounded-2xl overflow-hidden border border-[var(--border-color)] bg-[var(--bg-base)]/50">
                                <iframe
                                    width="100%"
                                    height="100%"
                                    frameBorder="0"
                                    scrolling="no"
                                    marginHeight="0"
                                    marginWidth="0"
                                    src={`https://maps.google.com/maps?q=${encodeURIComponent(event.location)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                                ></iframe>
                            </div>
                        </section>
                    </div>

                    {/* Right Col - Checkout Card */}
                    <div className="space-y-6">
                        <div className="bg-[var(--bg-base)]/50 rounded-2xl p-6 border border-[var(--border-color)] space-y-5 sticky top-24">
                            <div className="flex items-start gap-4 text-[var(--text-primary)]">
                                <Calendar className="w-6 h-6 text-purple-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-[var(--text-primary)]">Tanggal</p>
                                    <p className="text-sm">{new Date(event.date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                    <p className="text-sm">{new Date(event.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute:'2-digit' })} WIB</p>
                                </div>
                            </div>
                            
                            <div className="flex items-start gap-4 text-[var(--text-primary)]">
                                <MapPin className="w-6 h-6 text-purple-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-[var(--text-primary)]">Lokasi</p>
                                    <p className="text-sm">{event.location}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 text-[var(--text-primary)]">
                                <Ticket className="w-6 h-6 text-purple-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-[var(--text-primary)]">Sisa Kuota</p>
                                    <p className="text-sm">{totalQuota} tiket tersedia</p>
                                </div>
                            </div>

                            {/* Selected Tier Summary */}
                            {hasTiers && selectedTier && (
                                <div className="bg-purple-600/10 rounded-xl p-4 border border-purple-500/30">
                                    <p className="text-sm text-[var(--text-secondary)] mb-1">Tipe Dipilih</p>
                                    <p className="text-[var(--text-primary)] font-bold">{selectedTier.name}</p>
                                    <p className="text-purple-400 font-bold text-lg">Rp {selectedTier.price.toLocaleString('id-ID')}</p>
                                </div>
                            )}

                            <div className="pt-6 mt-6 border-t border-[var(--border-color)]">
                                {isSoldOut ? (
                                    <button disabled className="w-full py-4 rounded-xl bg-gray-700 text-[var(--text-secondary)] font-bold cursor-not-allowed">
                                        Tiket Habis
                                    </button>
                                ) : hasTiers && !selectedTier ? (
                                    <button disabled className="w-full py-4 rounded-xl bg-gray-700 text-[var(--text-secondary)] font-bold cursor-not-allowed">
                                        Pilih Tipe Tiket Dulu
                                    </button>
                                ) : (
                                    <Link
                                        to={`/checkout/${event.id}${selectedTier ? `?tier=${selectedTier.id}` : ''}`}
                                        className="block w-full py-4 text-center rounded-xl bg-purple-600 hover:bg-purple-500 text-[var(--text-primary)] font-bold transition-all shadow-lg shadow-purple-500/25"
                                    >
                                        Beli Tiket Sekarang
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

