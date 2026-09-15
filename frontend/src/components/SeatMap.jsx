import { useState, useEffect } from 'react';
import { Crown, Star, Ticket, Check, AlertCircle, Lock } from 'lucide-react';
import api from '../services/api';

export default function SeatMap({ eventId, eventTiers = [], selectedTierId, onSelectTier, onSeatsSelected, onHasSeatsChange, maxSeats = 2 }) {
    const [seats, setSeats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSeatIds, setSelectedSeatIds] = useState([]);

    useEffect(() => {
        if (!eventId) return;
        setLoading(true);
        api.get(`/events/${eventId}/seats`)
            .then(res => {
                const fetchedSeats = res.data.seats || [];
                setSeats(fetchedSeats);
                if (onHasSeatsChange) {
                    onHasSeatsChange(fetchedSeats.length > 0);
                }
            })
            .catch(err => {
                console.error(err);
                if (onHasSeatsChange) onHasSeatsChange(false);
            })
            .finally(() => setLoading(false));
    }, [eventId]);

    // Clear selected seats if selectedTierId changes
    useEffect(() => {
        setSelectedSeatIds([]);
        if (onSeatsSelected) onSeatsSelected([]);
    }, [selectedTierId]);

    // Group seats by row_code
    const rows = seats.reduce((acc, seat) => {
        if (!acc[seat.row_code]) {
            acc[seat.row_code] = [];
        }
        acc[seat.row_code].push(seat);
        return acc;
    }, {});

    const handleSeatClick = (seat) => {
        if (seat.status !== 'available') return;
        
        // If a specific tier is selected, enforce tier matching
        if (selectedTierId && seat.ticket_tier_id && seat.ticket_tier_id.toString() !== selectedTierId.toString()) {
            return;
        }

        const isAlreadySelected = selectedSeatIds.includes(seat.id);

        if (isAlreadySelected) {
            const next = selectedSeatIds.filter(id => id !== seat.id);
            setSelectedSeatIds(next);
            notifyParent(next);
        } else {
            if (selectedSeatIds.length >= maxSeats) {
                alert(`Anda hanya dapat memilih maksimal ${maxSeats} kursi.`);
                return;
            }
            const next = [...selectedSeatIds, seat.id];
            setSelectedSeatIds(next);
            notifyParent(next);
        }
    };

    const notifyParent = (ids) => {
        const selectedObjects = seats.filter(s => ids.includes(s.id));
        if (onSeatsSelected) onSeatsSelected(selectedObjects);
    };

    if (loading) return <div className="text-gray-400 text-center py-8">Memuat denah kursi venue...</div>;
    if (seats.length === 0) return null;

    // Find tier name for header indicator if selected
    const selectedTierObj = seats.find(s => s.ticket_tier_id?.toString() === selectedTierId?.toString())?.tier;

    return (
        <div className="bg-gray-900/90 rounded-3xl border border-gray-700/80 p-6 md:p-8 space-y-8 shadow-2xl">
            {/* Screen / Stage Header */}
            <div className="text-center space-y-3">
                <div className="w-3/4 mx-auto h-4 rounded-full bg-gradient-to-r from-purple-600 via-pink-500 to-amber-400 shadow-lg shadow-purple-500/20"></div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">PANGGUNG / LAYAR (STAGE)</p>
            </div>

            {/* Quick Tier Switcher Bar inside Seat Map */}
            {eventTiers && eventTiers.length > 0 && onSelectTier && (
                <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-400 text-center">Pilih Kelas / Tier Kursi:</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                            type="button"
                            onClick={() => onSelectTier(null)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                !selectedTierId
                                    ? 'bg-purple-600 border-purple-400 text-white shadow-md'
                                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'
                            }`}
                        >
                            Semua Tier
                        </button>
                        {eventTiers.map(t => {
                            const isSelected = selectedTierId?.toString() === t.id.toString();
                            const isVip = t.name.toLowerCase().includes('vip');
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => onSelectTier(t)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                            ? isVip
                                                ? 'bg-amber-500 border-amber-300 text-gray-950 font-black shadow-lg shadow-amber-500/20'
                                                : 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-500/20'
                                            : isVip
                                                ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                                                : 'bg-blue-500/10 border-blue-500/40 text-blue-300 hover:bg-blue-500/20'
                                    }`}
                                >
                                    {isVip ? <Crown size={13} /> : <Ticket size={13} />}
                                    <span>{t.name} (Rp {t.price.toLocaleString('id-ID')})</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Selected Tier Constraint Banner */}
            {selectedTierObj && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-center text-xs font-semibold text-amber-300 flex items-center justify-center gap-2">
                    <Crown size={14} className="text-amber-400" />
                    Menampilkan area khusus tier <strong>{selectedTierObj.name}</strong>. Kursi tier lain di-nonaktifkan.
                </div>
            )}

            {/* Seat Map Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-gray-300 py-3 border-y border-gray-800">
                <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-md bg-amber-500/20 border border-amber-500"></span>
                    <span>👑 VIP (Baris A-B)</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-md bg-blue-500/20 border border-blue-500"></span>
                    <span>🎫 Regular (Baris C-E)</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-md bg-emerald-500 border border-emerald-400"></span>
                    <span>✅ Dipilih</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-md bg-gray-800 border border-gray-700 opacity-40"></span>
                    <span>❌ Terisi / Beda Tier</span>
                </div>
            </div>

            {/* Seat Grid */}
            <div className="space-y-4 overflow-x-auto py-2">
                {Object.keys(rows).map(rowCode => (
                    <div key={rowCode} className="flex items-center justify-center gap-2 md:gap-3 min-w-fit">
                        {/* Row Label Left */}
                        <div className="w-6 text-center text-xs font-bold text-purple-400">{rowCode}</div>

                        {/* Seats in Row */}
                        <div className="flex items-center gap-2 md:gap-3">
                            {rows[rowCode].map(seat => {
                                const isBooked = seat.status !== 'available';
                                const isSelected = selectedSeatIds.includes(seat.id);
                                const tierName = seat.tier?.name || 'Regular';
                                const isVip = tierName.toLowerCase().includes('vip');

                                // Check tier mismatch
                                const isTierMismatched = selectedTierId && seat.ticket_tier_id && seat.ticket_tier_id.toString() !== selectedTierId.toString();
                                const isDisabled = isBooked || isTierMismatched;

                                let seatClass = 'border-gray-700 bg-gray-800/80 text-gray-300 hover:border-gray-500';
                                if (isBooked) {
                                    seatClass = 'border-gray-800 bg-gray-900/60 text-gray-600 opacity-25 cursor-not-allowed';
                                } else if (isTierMismatched) {
                                    seatClass = 'border-gray-800/50 bg-gray-950/40 text-gray-700 opacity-25 cursor-not-allowed';
                                } else if (isSelected) {
                                    seatClass = 'border-emerald-400 bg-emerald-500 text-gray-950 font-black shadow-lg shadow-emerald-500/25 scale-105 ring-2 ring-emerald-400/50';
                                } else if (isVip) {
                                    seatClass = 'border-amber-500 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 ring-2 ring-amber-500/40 shadow-md shadow-amber-500/10 font-bold';
                                } else {
                                    seatClass = 'border-blue-500/60 bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 ring-2 ring-blue-500/30 font-bold';
                                }

                                return (
                                    <button
                                        key={seat.id}
                                        type="button"
                                        disabled={isDisabled}
                                        onClick={() => handleSeatClick(seat)}
                                        className={`w-9 h-9 md:w-10 md:h-10 rounded-xl border text-xs font-bold transition-all flex items-center justify-center relative group cursor-pointer ${seatClass}`}
                                        title={
                                            isTierMismatched
                                                ? `Kursi ${seat.seat_code} (${tierName}) - Bukan bagian dari tier pilihan Anda`
                                                : `Kursi ${seat.seat_code} - ${tierName} (Rp ${seat.tier?.price?.toLocaleString('id-ID') || seat.event?.price?.toLocaleString('id-ID')})`
                                        }
                                    >
                                        {isSelected ? (
                                            <Check size={16} strokeWidth={3} />
                                        ) : isTierMismatched ? (
                                            <Lock size={12} className="opacity-40" />
                                        ) : (
                                            seat.seat_number
                                        )}

                                        {/* Hover Tooltip */}
                                        {!isDisabled && (
                                            <div className="absolute -top-9 left-1/2 -translate-x-1/2 bg-gray-950 text-white text-[10px] font-bold px-2 py-1 rounded-lg border border-gray-700 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 shadow-xl">
                                                {seat.seat_code} ({tierName})
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Row Label Right */}
                        <div className="w-6 text-center text-xs font-bold text-purple-400">{rowCode}</div>
                    </div>
                ))}
            </div>

            {/* Selected Seats Summary Bar */}
            {selectedSeatIds.length > 0 && (
                <div className="bg-purple-600/10 border border-purple-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} className="text-purple-400 shrink-0" />
                        <div>
                            <p className="text-xs text-gray-400">Kursi Dipilih ({selectedSeatIds.length}/{maxSeats}):</p>
                            <p className="text-white font-bold text-sm">
                                {seats.filter(s => selectedSeatIds.includes(s.id)).map(s => `${s.seat_code} (${s.tier?.name || 'Regular'})`).join(', ')}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
