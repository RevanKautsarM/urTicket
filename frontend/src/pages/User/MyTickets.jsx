import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ticketService from '../../services/ticketService';
import { getStorageUrl } from '../../services/api';
import DynamicTicketQR from '../../components/DynamicTicketQR';
import { Ticket, Calendar, MapPin, X, QrCode, AlertCircle, ArrowRight } from 'lucide-react';

export default function MyTickets() {
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all');
    const [selectedTicket, setSelectedTicket] = useState(null);

    const fetchTickets = () => {
        setLoading(true);
        setError('');
        ticketService.getTickets()
            .then(res => setTickets(res.data.tickets || []))
            .catch(() => setError('Gagal memuat daftar tiket. Silakan coba lagi.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchTickets();
    }, []);

    const activeCount = tickets.filter(t => t.status === 'active').length;
    const usedCount = tickets.filter(t => t.status !== 'active').length;

    const filteredTickets = tickets.filter(t => {
        if (filter === 'active') return t.status === 'active';
        if (filter === 'used') return t.status !== 'active';
        return true;
    });

    const renderPoster = (poster) => getStorageUrl(poster);

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Tiket Saya
                    </h1>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                        Kelola e-ticket Anda dan tampilkan Dynamic QR saat check-in di lokasi acara.
                    </p>
                </div>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shrink-0"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                >
                    <span>Jelajahi Event</span>
                    <ArrowRight size={14} />
                </Link>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Total Tiket</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{tickets.length}</p>
                </div>
                <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Tiket Aktif</p>
                    <p className="text-2xl font-bold mt-1 text-emerald-500">{activeCount}</p>
                </div>
                <div className="rounded-2xl border p-5" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Sudah Digunakan</p>
                    <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-secondary)' }}>{usedCount}</p>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-2">
                {[
                    { key: 'all', label: `Semua (${tickets.length})` },
                    { key: 'active', label: `Aktif (${activeCount})` },
                    { key: 'used', label: `Terpakai (${usedCount})` },
                ].map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setFilter(tab.key)}
                        className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
                        style={{
                            backgroundColor: filter === tab.key ? 'var(--color-primary)' : 'var(--bg-surface)',
                            borderColor: filter === tab.key ? 'var(--color-primary)' : 'var(--border-color)',
                            color: filter === tab.key ? '#FFFFFF' : 'var(--text-secondary)',
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map(n => (
                        <div key={n} className="rounded-2xl border p-5 animate-pulse space-y-3"
                            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                            <div className="h-32 rounded-xl" style={{ backgroundColor: 'var(--bg-muted)' }} />
                            <div className="h-5 w-3/4 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                            <div className="h-4 w-1/2 rounded" style={{ backgroundColor: 'var(--bg-muted)' }} />
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="rounded-2xl border p-8 text-center space-y-3"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <AlertCircle size={32} className="mx-auto text-red-500" />
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{error}</p>
                    <button
                        onClick={fetchTickets}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                        Coba Lagi
                    </button>
                </div>
            ) : filteredTickets.length === 0 ? (
                <div className="rounded-2xl border p-12 text-center space-y-3"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <Ticket size={40} className="mx-auto" style={{ color: 'var(--text-muted)' }} />
                    <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Belum ada tiket</h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {filter === 'all'
                            ? 'Anda belum memiliki tiket event. Jelajahi event menarik sekarang!'
                            : 'Tidak ada tiket pada kategori filter ini.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredTickets.map(ticket => {
                        const isActive = ticket.status === 'active';
                        const event = ticket.order?.event;
                        return (
                            <div key={ticket.id} className="rounded-2xl border overflow-hidden flex flex-col justify-between"
                                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                                <div>
                                    <div className="aspect-[16/9] w-full relative overflow-hidden" style={{ backgroundColor: 'var(--bg-muted)' }}>
                                        {event?.poster ? (
                                            <img src={renderPoster(event.poster)} alt={event.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center">
                                                <Ticket size={32} style={{ color: 'var(--text-muted)' }} />
                                            </div>
                                        )}
                                        <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold ${isActive ? 'bg-emerald-500 text-white' : 'bg-gray-600 text-white'}`}>
                                            {isActive ? 'Aktif' : 'Terpakai'}
                                        </span>
                                    </div>

                                    <div className="p-5 space-y-2.5">
                                        <h3 className="font-bold text-base line-clamp-1" style={{ color: 'var(--text-primary)' }}>
                                            {event?.title || 'Event'}
                                        </h3>
                                        <div className="space-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                            {event?.date && (
                                                <p className="flex items-center gap-1.5">
                                                    <Calendar size={13} style={{ color: 'var(--color-primary)' }} />
                                                    <span>{new Date(event.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                </p>
                                            )}
                                            {event?.location && (
                                                <p className="flex items-center gap-1.5 line-clamp-1">
                                                    <MapPin size={13} style={{ color: 'var(--color-primary)' }} />
                                                    <span className="truncate">{event.location}</span>
                                                </p>
                                            )}
                                        </div>
                                        <div className="pt-2 flex items-center justify-between text-xs">
                                            <span className="font-mono font-semibold" style={{ color: 'var(--text-muted)' }}>
                                                {ticket.ticket_number}
                                            </span>
                                            {ticket.seat_code && (
                                                <span className="px-2 py-0.5 rounded font-semibold"
                                                    style={{ backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
                                                    Kursi {ticket.seat_code}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="px-5 pb-5">
                                    <button
                                        onClick={() => setSelectedTicket(ticket)}
                                        className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
                                        style={{ backgroundColor: 'var(--color-primary)' }}
                                    >
                                        <QrCode size={15} />
                                        <span>Lihat Tiket &amp; QR</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Ticket Detail Modal */}
            {selectedTicket && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-2xl border p-6 relative space-y-5"
                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                        <button
                            onClick={() => setSelectedTicket(null)}
                            className="absolute top-4 right-4 p-1.5 rounded-lg hover:opacity-70 cursor-pointer"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <X size={18} />
                        </button>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-primary)' }}>
                                E-Ticket Resmi
                            </p>
                            <h3 className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                                {selectedTicket.order?.event?.title}
                            </h3>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                {selectedTicket.order?.tier?.name || 'Regular'}
                                {selectedTicket.seat_code ? ` · Kursi ${selectedTicket.seat_code}` : ''}
                            </p>
                        </div>

                        <div className="p-4 bg-white rounded-xl flex flex-col items-center justify-center border"
                            style={{ borderColor: 'var(--border-soft)' }}>
                            <DynamicTicketQR ticket={selectedTicket} active={selectedTicket.status === 'active'} size="lg" />
                            <p className="mt-3 text-xs font-mono font-bold text-gray-600 tracking-widest">
                                {selectedTicket.ticket_number}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
