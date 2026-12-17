import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ScanLine, Ticket, Plus, Users } from 'lucide-react';
import api from '../../services/api';

export default function OrganizerDashboard() {
    const [stats, setStats] = useState({ active_events: [], total_checked_in: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/organizer/dashboard')
            .then(res => setStats(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>Organizer Dashboard</h1>
                    <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Kelola event, penjualan tiket, dan tim Gate Scanner Anda.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <Link to="/organizer/events/create" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-semibold transition-all" style={{ backgroundColor: 'var(--color-primary)' }}>
                        <Plus size={16} />
                        Buat Event
                    </Link>
                    <Link to="/organizer/events" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                        <Calendar size={16} />
                        Event Saya
                    </Link>
                    <Link to="/organizer/scanners" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                        <Users size={16} />
                        Kelola Scanner
                    </Link>
                    <Link to="/scan" className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', color: 'var(--color-primary)' }}>
                        <ScanLine size={16} />
                        Mulai Scan QR
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-6 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                        <Calendar size={28} className="text-blue-400" />
                    </div>
                    <div>
                        <p className="text-gray-400 text-sm mb-1">Event Aktif</p>
                        <p className="text-3xl font-bold text-white">{stats.active_events.length}</p>
                    </div>
                </div>
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-6 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                        <Ticket size={28} className="text-green-400" />
                    </div>
                    <div>
                        <p className="text-gray-400 text-sm mb-1">Total Tiket Tervalidasi</p>
                        <p className="text-3xl font-bold text-white">{stats.total_checked_in}</p>
                    </div>
                </div>
            </div>

            {/* Ringkasan Penjualan & Komisi Platform */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
                    <p className="text-gray-400 text-xs mb-1">Total Tiket Terjual</p>
                    <p className="text-2xl font-bold text-white">{stats.total_tickets_sold ?? 0}</p>
                </div>
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
                    <p className="text-gray-400 text-xs mb-1">Total Penjualan (Gross)</p>
                    <p className="text-2xl font-bold text-blue-400">Rp {(stats.total_sales ?? 0).toLocaleString('id-ID')}</p>
                </div>
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
                    <p className="text-gray-400 text-xs mb-1">Komisi Platform ({stats.commission_percentage ?? 0}%)</p>
                    <p className="text-2xl font-bold text-amber-400">- Rp {(stats.total_commission ?? 0).toLocaleString('id-ID')}</p>
                </div>
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-5">
                    <p className="text-gray-400 text-xs mb-1">Estimasi Pendapatan Bersih</p>
                    <p className="text-2xl font-bold text-emerald-400">Rp {(stats.net_revenue ?? 0).toLocaleString('id-ID')}</p>
                </div>
            </div>

            <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-700">
                    <h2 className="text-lg font-bold text-white">Event Aktif / Terdekat</h2>
                    <p className="text-sm text-gray-400">Pilih event yang akan Anda kelola hari ini</p>
                </div>
                
                {stats.active_events.length > 0 ? (
                    <div className="divide-y divide-gray-700">
                        {stats.active_events.map(event => (
                            <div key={event.id} className="p-6 flex flex-col sm:flex-row gap-4 items-center justify-between hover:bg-gray-700/20 transition-colors">
                                <div>
                                    <h3 className="font-bold text-lg text-white mb-1">{event.title}</h3>
                                    <div className="flex gap-4 text-sm text-gray-400">
                                        <span>📅 {new Date(event.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                        <span>📍 {event.location}</span>
                                    </div>
                                </div>
                                <Link to="/organizer/checkin" className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm font-semibold transition-colors">
                                    <ScanLine size={16} /> Scan Event Ini
                                </Link>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="p-12 text-center text-gray-500">
                        Tidak ada event aktif hari ini.
                    </div>
                )}
            </div>
        </div>
    );
}
