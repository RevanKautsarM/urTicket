import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Calendar, MapPin, QrCode, Check, X, Ticket } from 'lucide-react';

export default function ScannerDashboard() {
    const { scannerAssignments, refreshScannerAssignments } = useAuth();
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    useEffect(() => {
        refreshScannerAssignments().finally(() => setLoading(false));
    }, []);

    const handleRespond = async (id, action) => {
        setBusyId(id);
        try {
            await api.post(`/scanner/assignments/${id}/${action}`);
            await refreshScannerAssignments();
        } catch (err) {
            alert(err.response?.data?.message || 'Gagal memproses undangan.');
        } finally {
            setBusyId(null);
        }
    };

    const pending = scannerAssignments.filter(a => a.invitation_status === 'pending');
    const accepted = scannerAssignments.filter(a => a.invitation_status === 'accepted');

    return (
        <div className="max-w-screen-lg mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Tugas Gate Scanner</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Kelola undangan scanner dan mulai pemindaian tiket untuk event yang ditugaskan.
                </p>
            </div>

            {loading ? (
                <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>Memuat penugasan...</div>
            ) : pending.length === 0 && accepted.length === 0 ? (
                <div className="rounded-2xl border p-12 text-center space-y-2" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <Ticket size={36} className="mx-auto" style={{ color: 'var(--text-muted)' }} />
                    <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>Belum ada penugasan Gate Scanner</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Undangan dari Organizer akan muncul di sini.</p>
                </div>
            ) : (
                <>
                    {pending.length > 0 && (
                        <section className="space-y-3">
                            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Undangan Menunggu</h2>
                            <div className="space-y-3">
                                {pending.map(item => (
                                    <div key={item.id} className="rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                                        <div className="space-y-1">
                                            <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{item.event?.title}</p>
                                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                                Diundang oleh: <strong>{item.granter_name || 'Organizer'}</strong>
                                            </p>
                                            {item.event?.location && (
                                                <p className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                                                    <MapPin size={12} /> {item.event.location}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={() => handleRespond(item.id, 'reject')}
                                                disabled={busyId === item.id}
                                                className="px-4 py-2 rounded-xl text-xs font-semibold border text-red-500 border-red-500/30 flex items-center gap-1 cursor-pointer"
                                            >
                                                <X size={14} /> Tolak
                                            </button>
                                            <button
                                                onClick={() => handleRespond(item.id, 'accept')}
                                                disabled={busyId === item.id}
                                                className="px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                                                style={{ backgroundColor: 'var(--color-primary)' }}
                                            >
                                                <Check size={14} /> Terima
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {accepted.length > 0 && (
                        <section className="space-y-3">
                            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Event yang Ditugaskan</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {accepted.map(item => (
                                    <div key={item.id} className="rounded-2xl border p-5 flex flex-col justify-between gap-4"
                                        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                                        <div className="space-y-1.5">
                                            <p className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>{item.event?.title}</p>
                                            {item.event?.date && (
                                                <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                                                    <Calendar size={13} /> {new Date(item.event.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB
                                                </p>
                                            )}
                                            <div className="flex flex-wrap gap-1.5">
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${item.event?.is_scanner_active ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                                                    {item.event?.operational_status || 'Upcoming'}
                                                </span>
                                            </div>
                                            {!item.event?.is_scanner_active && (
                                                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                                    {item.event?.operational_status === 'Ended'
                                                        ? 'Event telah berakhir. Pemindaian tiket sudah tidak tersedia.'
                                                        : item.event?.status === 'cancelled'
                                                            ? 'Event dibatalkan.'
                                                            : `Event belum dimulai. Gate Scanner akan tersedia pada ${item.event?.date ? new Date(item.event.date).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'} WIB.`}
                                                </p>
                                            )}
                                        </div>
                                        {item.is_active && item.event?.is_scanner_active && (
                                            <Link
                                                to="/scan"
                                                className="w-full py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2"
                                                style={{ backgroundColor: 'var(--color-primary)' }}
                                            >
                                                <QrCode size={15} /> Mulai Scan
                                            </Link>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}
