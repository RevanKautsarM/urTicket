import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import paymentService from '../../services/paymentService';
import orderService from '../../services/orderService';
import {
    CheckCircle, ShieldCheck, QrCode, Clock, ArrowLeft, RefreshCw, AlertCircle, Loader2
} from 'lucide-react';

function loadSnapScript(clientKey) {
    return new Promise((resolve, reject) => {
        if (window.snap) {
            resolve(window.snap);
            return;
        }
        const existing = document.getElementById('midtrans-snap-script');
        if (existing) {
            existing.addEventListener('load', () => resolve(window.snap));
            existing.addEventListener('error', reject);
            return;
        }
        const script = document.createElement('script');
        script.id = 'midtrans-snap-script';
        script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
        script.setAttribute('data-client-key', clientKey || '');
        script.async = true;
        script.onload = () => resolve(window.snap);
        script.onerror = reject;
        document.body.appendChild(script);
    });
}

export default function Payment() {
    const { orderNumber } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [payment, setPayment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState('');

    const syncStatus = useCallback(async () => {
        setChecking(true);
        try {
            const res = await paymentService.checkMidtransStatus(orderNumber);
            if (res.data.order) setOrder(res.data.order);
            if (res.data.payment) setPayment(res.data.payment);
        } catch {
            // ignore
        } finally {
            setChecking(false);
        }
    }, [orderNumber]);

    useEffect(() => {
        setLoading(true);
        orderService.getOrders()
            .then(res => {
                const found = (res.data.orders || []).find(o => o.order_number === orderNumber);
                if (!found) {
                    setError('Pesanan tidak ditemukan.');
                } else {
                    setOrder(found);
                }
            })
            .catch(() => setError('Gagal memuat data pesanan.'))
            .finally(() => setLoading(false));
    }, [orderNumber]);

    const handlePayWithMidtrans = async () => {
        setPaying(true);
        setError('');
        try {
            const res = await paymentService.createSnapToken(orderNumber);
            const { snap_token, client_key, payment: pmt } = res.data;
            if (pmt) setPayment(pmt);

            await loadSnapScript(client_key);
            if (!window.snap) {
                throw new Error('Midtrans Snap gagal dimuat.');
            }

            window.snap.pay(snap_token, {
                onSuccess: () => syncStatus(),
                onPending: () => syncStatus(),
                onError: () => {
                    setError('Pembayaran gagal diproses. Silakan coba lagi.');
                    syncStatus();
                },
                onClose: () => syncStatus(),
            });
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Gagal memulai pembayaran Midtrans.');
        } finally {
            setPaying(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <Loader2 size={32} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
                <AlertCircle size={40} className="mx-auto text-red-500" />
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{error || 'Pesanan tidak ditemukan.'}</p>
                <button
                    onClick={() => navigate('/')}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                >
                    Kembali ke Beranda
                </button>
            </div>
        );
    }

    const isPaid = order.status === 'paid' || payment?.status === 'success';
    const isCancelledOrFailed = ['cancelled', 'expired', 'failed'].includes(order.status) || ['expired', 'cancelled', 'failed'].includes(payment?.status);

    return (
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
            <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 text-xs font-semibold hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
            >
                <ArrowLeft size={15} /> Kembali
            </button>

            <div className="rounded-2xl border p-6 sm:p-8 space-y-6" style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                {/* Header */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b" style={{ borderColor: 'var(--border-softer)' }}>
                    <div>
                        <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{order.order_number}</p>
                        <h1 className="text-xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                            {order.event?.title || 'Pembayaran Tiket'}
                        </h1>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                            {order.quantity} tiket
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Pembayaran</p>
                        <p className="text-xl font-bold mt-0.5" style={{ color: 'var(--color-primary)' }}>
                            Rp {Number(order.total_price).toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 bg-red-500/10 border-red-500/30 text-red-500">
                        <AlertCircle size={15} />
                        <span>{error}</span>
                    </div>
                )}

                {/* Status: PAID */}
                {isPaid ? (
                    <div className="p-6 rounded-xl border text-center space-y-4 bg-emerald-500/10 border-emerald-500/30">
                        <CheckCircle size={40} className="mx-auto text-emerald-500" />
                        <div>
                            <h2 className="text-lg font-bold text-emerald-500">Pembayaran Berhasil Diverifikasi!</h2>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                E-Ticket Anda telah diterbitkan dan siap digunakan saat check-in.
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/my-tickets')}
                            className="px-6 py-3 rounded-xl text-xs font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            Lihat Tiket Saya
                        </button>
                    </div>
                ) : isCancelledOrFailed ? (
                    <div className="p-6 rounded-xl border text-center space-y-4 bg-red-500/10 border-red-500/30">
                        <AlertCircle size={40} className="mx-auto text-red-500" />
                        <div>
                            <h2 className="text-lg font-bold text-red-500">Pembayaran Kedaluwarsa / Dibatalkan</h2>
                            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                                Transaksi ini tidak lagi aktif. Silakan buat pesanan baru jika tiket masih tersedia.
                            </p>
                        </div>
                        <button
                            onClick={() => navigate('/')}
                            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
                            style={{ backgroundColor: 'var(--color-primary)' }}
                        >
                            Jelajahi Event
                        </button>
                    </div>
                ) : (
                    /* Status: PENDING */
                    <div className="space-y-5">
                        <div className="p-4 rounded-xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-base)', borderColor: 'var(--border-soft)' }}>
                            <Clock size={20} className="text-amber-500 shrink-0" />
                            <div>
                                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Menunggu Pembayaran (QRIS Midtrans Sandbox)</p>
                                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    Klik tombol di bawah untuk membuka popup pembayaran QRIS Midtrans.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={handlePayWithMidtrans}
                                disabled={paying}
                                className="flex-1 py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 cursor-pointer"
                                style={{ backgroundColor: 'var(--color-primary)' }}
                            >
                                {paying ? <Loader2 size={16} className="animate-spin" /> : <QrCode size={16} />}
                                <span>{paying ? 'Membuka Midtrans...' : 'Bayar dengan QRIS (Midtrans)'}</span>
                            </button>

                            <button
                                onClick={syncStatus}
                                disabled={checking}
                                className="px-4 py-3.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                            >
                                <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
                                <span>Cek Status</span>
                            </button>
                        </div>

                        <div className="flex items-center justify-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            <ShieldCheck size={14} />
                            <span>Diverifikasi otomatis oleh backend melalui Midtrans Payment Notification.</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
