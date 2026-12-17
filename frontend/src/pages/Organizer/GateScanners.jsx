import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Search, UserCheck, ShieldOff, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export default function GateScanners() {
    const [events, setEvents] = useState([]);
    const [selectedEventId, setSelectedEventId] = useState('');
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);

    const [email, setEmail] = useState('');
    const [startTime, setStartTime] = useState('');
    const [expirationTime, setExpirationTime] = useState('');
    const [lookingUp, setLookingUp] = useState(false);
    const [previewUser, setPreviewUser] = useState(null);
    const [inviting, setInviting] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', message: '' });

    useEffect(() => {
        api.get('/organizer/events')
            .then(res => {
                const list = res.data.events || [];
                setEvents(list);
                if (list.length > 0) setSelectedEventId(String(list[0].id));
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, []);

    const fetchMembers = (eventId) => {
        if (!eventId) return;
        api.get('/organizer/team', { params: { event_id: eventId } })
            .then(res => setMembers(res.data.members || []))
            .catch(() => setMembers([]));
    };

    useEffect(() => {
        if (selectedEventId) fetchMembers(selectedEventId);
    }, [selectedEventId]);

    const handleLookup = async (e) => {
        e.preventDefault();
        setLookingUp(true);
        setPreviewUser(null);
        setFeedback({ type: '', message: '' });
        try {
            const res = await api.post('/organizer/team/lookup', { email });
            setPreviewUser(res.data.user);
        } catch (err) {
            setFeedback({ type: 'error', message: err.response?.data?.message || 'Akun tidak ditemukan.' });
        } finally {
            setLookingUp(false);
        }
    };

    const handleConfirmInvite = async () => {
        setInviting(true);
        setFeedback({ type: '', message: '' });
        try {
            const res = await api.post('/organizer/team/invite', {
                email,
                event_id: Number(selectedEventId),
                start_time: startTime || null,
                expiration_time: expirationTime || null,
            });
            setFeedback({ type: 'success', message: res.data.message });
            setPreviewUser(null);
            setEmail('');
            setStartTime('');
            setExpirationTime('');
            fetchMembers(selectedEventId);
        } catch (err) {
            setFeedback({ type: 'error', message: err.response?.data?.message || 'Gagal mengirim undangan.' });
        } finally {
            setInviting(false);
        }
    };

    const handleRevoke = async (memberId) => {
        if (!window.confirm('Cabut akses Gate Scanner ini?')) return;
        try {
            await api.post(`/organizer/team/${memberId}/revoke`);
            fetchMembers(selectedEventId);
        } catch (err) {
            alert(err.response?.data?.message || 'Gagal mencabut akses.');
        }
    };

    const badgeStyle = (status) => {
        if (status === 'active') return 'bg-emerald-500/15 text-emerald-500';
        if (status === 'pending' || status === 'scheduled') return 'bg-amber-500/15 text-amber-500';
        return 'bg-red-500/15 text-red-500';
    };

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Kelola Gate Scanner</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Undang petugas scanner berdasarkan email untuk event milik Anda. Undangan harus diterima terlebih dahulu.
                </p>
            </div>

            {feedback.message && (
                <div className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${feedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : 'bg-red-500/10 border-red-500/30 text-red-500'}`}>
                    {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    <span>{feedback.message}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Form Undang */}
                <div className="lg:col-span-5 rounded-2xl border p-6 space-y-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Undang Scanner Baru</h2>

                    <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Pilih Event</label>
                        <select
                            value={selectedEventId}
                            onChange={(e) => setSelectedEventId(e.target.value)}
                            disabled={loading}
                            className="w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        >
                            {events.map(ev => (
                                <option key={ev.id} value={ev.id}>{ev.title}</option>
                            ))}
                        </select>
                    </div>

                    <form onSubmit={handleLookup} className="space-y-3">
                        <div>
                            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email Pengguna urTicket</label>
                            <div className="flex gap-2">
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => { setEmail(e.target.value); setPreviewUser(null); }}
                                    placeholder="petugas@email.com"
                                    className="flex-1 px-3.5 py-2.5 rounded-xl text-sm border outline-none"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                                <button
                                    type="submit"
                                    disabled={lookingUp || !selectedEventId}
                                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    style={{ backgroundColor: 'var(--color-primary)' }}
                                >
                                    {lookingUp ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                                    <span>Cari</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Mulai (Opsional)</label>
                                <input
                                    type="datetime-local"
                                    value={startTime}
                                    onChange={(e) => setStartTime(e.target.value)}
                                    className="w-full px-2.5 py-2 rounded-xl text-xs border"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Berakhir (Opsional)</label>
                                <input
                                    type="datetime-local"
                                    value={expirationTime}
                                    onChange={(e) => setExpirationTime(e.target.value)}
                                    className="w-full px-2.5 py-2 rounded-xl text-xs border"
                                    style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                />
                            </div>
                        </div>
                    </form>

                    {previewUser && (
                        <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--color-primary)' }}>
                            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--color-primary)' }}>
                                <UserCheck size={15} />
                                <span>Pengguna ditemukan</span>
                            </div>
                            <div className="text-xs space-y-1">
                                <p><span style={{ color: 'var(--text-muted)' }}>Nama:</span> <strong style={{ color: 'var(--text-primary)' }}>{previewUser.name}</strong></p>
                                <p><span style={{ color: 'var(--text-muted)' }}>Email:</span> <strong style={{ color: 'var(--text-primary)' }}>{previewUser.masked_email}</strong></p>
                            </div>
                            <div className="flex gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setPreviewUser(null)}
                                    className="flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}
                                >
                                    Tidak, periksa kembali
                                </button>
                                <button
                                    type="button"
                                    onClick={handleConfirmInvite}
                                    disabled={inviting}
                                    className="flex-1 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                    style={{ backgroundColor: 'var(--color-primary)' }}
                                >
                                    {inviting ? 'Mengirim...' : 'Konfirmasi Undangan'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Daftar Scanner */}
                <div className="lg:col-span-7 rounded-2xl border p-6 space-y-4" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>Daftar Gate Scanner</h2>
                    {members.length === 0 ? (
                        <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>Belum ada Gate Scanner untuk event ini.</p>
                    ) : (
                        <div className="space-y-3">
                            {members.map(m => (
                                <div key={m.id} className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                    style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                                    <div>
                                        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{m.name}</p>
                                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.masked_email}</p>
                                        <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeStyle(m.access_status)}`}>
                                            {m.access_status}
                                        </span>
                                    </div>
                                    {(m.access_status === 'pending' || m.access_status === 'active' || m.access_status === 'scheduled') && (
                                        <button
                                            onClick={() => handleRevoke(m.id)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-500 border border-red-500/30 hover:bg-red-500/10 cursor-pointer shrink-0"
                                        >
                                            <ShieldOff size={13} />
                                            <span>Cabut Akses</span>
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
