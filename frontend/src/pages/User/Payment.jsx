import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import paymentService from '../../services/paymentService';
import orderService from '../../services/orderService';
import {
    CheckCircle, ShieldCheck, Copy, QrCode, Landmark, Wallet, Clock, ChevronRight, ArrowLeft
} from 'lucide-react';

const METHOD_ICONS = {
    qris: QrCode,
    bank: Landmark,
    ewallet: Wallet,
};

const BANK_LOGOS = {
    va_bca: { color: '#003D79', label: 'BCA' },
    va_bni: { color: '#E84E10', label: 'BNI' },
    va_bri: { color: '#00529C', label: 'BRI' },
    va_mandiri: { color: '#003A70', label: 'Mandiri' },
};

const WALLET_COLORS = {
    gopay: '#00AED6',
    ovo: '#4C3494',
    dana: '#108EE9',
    shopeepay: '#EE4D2D',
};

export default function Payment() {
    const { orderNumber } = useParams();
    const navigate = useNavigate();

    const [step, setStep] = useState('select'); // 'select' | 'invoice' | 'success'
    const [order, setOrder] = useState(null);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [selectedMethod, setSelectedMethod] = useState('');
    const [payment, setPayment] = useState(null);
    const [instructions, setInstructions] = useState(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [tickets, setTickets] = useState([]);

    // Fetch order + payment methods
    useEffect(() => {
        Promise.all([
            orderService.getOrders(),
            paymentService.getMethods(),
        ]).then(([orderRes, methodsRes]) => {
            const currentOrder = orderRes.data.orders.find(o => o.order_number === orderNumber);
            if (currentOrder && currentOrder.status === 'pending') {
                setOrder(currentOrder);
            } else if (currentOrder && currentOrder.status !== 'pending') {
                setError('Pesanan sudah dibayar atau tidak valid.');
            } else {
                setError('Pesanan tidak ditemukan.');
            }
            setPaymentMethods(methodsRes.data.payment_methods || []);
        })
            .catch(() => setError('Gagal mengambil data.'))
            .finally(() => setLoading(false));
    }, [orderNumber]);

    const handleSelectMethod = (methodId) => {
        setSelectedMethod(methodId);
    };

    const handleCreateInvoice = async () => {
        if (!selectedMethod) return;
        setProcessing(true);
        setError('');

        try {
            const res = await paymentService.createInvoice({
                order_number: orderNumber,
                payment_method: selectedMethod,
            });
            setPayment(res.data.payment);
            setInstructions(res.data.instructions);
            setStep('invoice');
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal membuat invoice.');
        } finally {
            setProcessing(false);
        }
    };

    const handleConfirmPayment = async () => {
        setProcessing(true);
        setError('');

        try {
            const res = await paymentService.confirm({ payment_id: payment.id });
            setTickets(res.data.tickets || []);
            setStep('success');
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal mengkonfirmasi pembayaran.');
        } finally {
            setProcessing(false);
        }
    };

    const handleCopyCode = () => {
        if (instructions?.code) {
            navigator.clipboard.writeText(instructions.code.replace(/\s/g, ''));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (loading) return <div className="text-white text-center py-20">Memuat rincian tagihan...</div>;
    if (!order && error) return <div className="text-white text-center py-20">{error}</div>;

    // ===================== STEP: SUCCESS =====================
    if (step === 'success') {
        return (
            <div className="max-w-xl mx-auto px-4 py-12">
                <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-soft)] shadow-2xl p-8 text-center">
                    <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center animate-bounce">
                        <CheckCircle size={44} className="text-green-400" />
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Pembayaran Berhasil!</h1>
                    <p className="text-[var(--text-secondary)] mb-8">Tiket Anda telah diterbitkan. Silakan cek halaman Tiket Saya.</p>

                    <div className="bg-[var(--bg-base)]/50 rounded-2xl border border-[var(--border-soft)] p-6 mb-8 space-y-3 text-left">
                        <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)] text-sm">Metode</span>
                            <span className="text-white text-sm font-semibold">{payment?.payment_method?.toUpperCase()}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)] text-sm">Total</span>
                            <span className="text-green-400 text-sm font-bold">Rp {order?.total_price?.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[var(--text-secondary)] text-sm">Jumlah Tiket</span>
                            <span className="text-white text-sm font-semibold">{tickets.length} tiket</span>
                        </div>
                    </div>

                    <button
                        onClick={() => navigate('/dashboard')}
                        className="w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all shadow-lg shadow-purple-500/25"
                    >
                        Lihat Tiket Saya
                    </button>
                </div>
            </div>
        );
    }

    // ===================== STEP: INVOICE =====================
    if (step === 'invoice') {
        const isQris = payment?.payment_method === 'qris';

        return (
            <div className="max-w-xl mx-auto px-4 py-12">
                <button onClick={() => setStep('select')} className="flex items-center text-[var(--text-secondary)] hover:text-white transition-colors mb-6">
                    <ArrowLeft size={20} className="mr-2" /> Ganti Metode
                </button>

                <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-soft)] shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 p-6 border-b border-[var(--border-soft)]">
                        <div className="flex items-center gap-3">
                            <Clock size={20} className="text-yellow-400" />
                            <span className="text-yellow-400 font-semibold text-sm">Menunggu Pembayaran</span>
                        </div>
                        <h2 className="text-xl font-bold text-white mt-2">{instructions?.title}</h2>
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Total */}
                        <div className="bg-[var(--bg-base)]/50 rounded-2xl p-5 border border-[var(--border-soft)] text-center">
                            <p className="text-sm text-[var(--text-secondary)] mb-1">Total Pembayaran</p>
                            <p className="text-3xl font-bold text-purple-400">Rp {order?.total_price?.toLocaleString('id-ID')}</p>
                        </div>

                        {/* QRIS QR Code (simulated) */}
                        {isQris && (
                            <div className="flex justify-center">
                                <div className="bg-white p-6 rounded-2xl">
                                    <div className="w-48 h-48 bg-gradient-to-br from-gray-200 to-gray-300 rounded-xl flex flex-col items-center justify-center gap-2">
                                        <QrCode size={80} className="text-[var(--text-primary)]" />
                                        <span className="text-xs text-[var(--text-secondary)] font-semibold">QRIS Simulasi</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Payment Code */}
                        <div className="bg-[var(--bg-base)]/50 rounded-2xl p-5 border border-[var(--border-soft)]">
                            <p className="text-sm text-[var(--text-secondary)] mb-2">{instructions?.code_label}</p>
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-xl font-mono font-bold text-white tracking-wider">{instructions?.code}</span>
                                <button
                                    onClick={handleCopyCode}
                                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 text-sm font-semibold hover:bg-purple-600/30 transition-all"
                                >
                                    <Copy size={14} />
                                    {copied ? 'Tersalin!' : 'Salin'}
                                </button>
                            </div>
                        </div>

                        {/* Instructions */}
                        <div>
                            <h3 className="text-white font-semibold mb-3">Cara Pembayaran:</h3>
                            <ol className="space-y-2">
                                {instructions?.steps?.map((s, i) => (
                                    <li key={i} className="flex gap-3 text-sm text-[var(--text-primary)]">
                                        <span className="shrink-0 w-6 h-6 rounded-full bg-purple-600/20 border border-purple-500/30 text-purple-300 flex items-center justify-center text-xs font-bold">
                                            {i + 1}
                                        </span>
                                        {s}
                                    </li>
                                ))}
                            </ol>
                        </div>

                        {error && (
                            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                                {error}
                            </div>
                        )}

                        {/* Confirm Button (Simulasi) */}
                        <button
                            onClick={handleConfirmPayment}
                            disabled={processing}
                            className="w-full py-4 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold transition-all shadow-lg shadow-green-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <CheckCircle size={20} />
                            {processing ? 'Memproses...' : 'Saya Sudah Bayar (Konfirmasi)'}
                        </button>

                        <p className="text-center text-xs text-[var(--text-muted)]">
                            Ini adalah simulasi pembayaran. Klik tombol di atas untuk mengkonfirmasi pembayaran secara instan.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    // ===================== STEP: SELECT METHOD =====================
    return (
        <div className="max-w-2xl mx-auto px-4 py-12">
            <button onClick={() => navigate(-1)} className="flex items-center text-[var(--text-secondary)] hover:text-white transition-colors mb-6">
                <ArrowLeft size={20} className="mr-2" /> Kembali
            </button>

            <div className="text-center mb-8">
                <ShieldCheck size={48} className="mx-auto text-purple-400 mb-4" />
                <h1 className="text-3xl font-bold text-white mb-2">Pilih Metode Pembayaran</h1>
                <p className="text-[var(--text-secondary)]">Pesanan: <span className="font-mono text-white">{orderNumber}</span></p>
            </div>

            {/* Order Summary */}
            <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-soft)] p-6 mb-8 flex justify-between items-center">
                <div>
                    <p className="text-sm text-[var(--text-secondary)]">Event</p>
                    <p className="text-white font-semibold">{order?.event?.title}</p>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">{order?.quantity} tiket</p>
                </div>
                <div className="text-right">
                    <p className="text-sm text-[var(--text-secondary)]">Total</p>
                    <p className="text-2xl font-bold text-purple-400">Rp {order?.total_price?.toLocaleString('id-ID')}</p>
                </div>
            </div>

            {/* Payment Method Groups */}
            <div className="space-y-6">
                {paymentMethods.map((group) => {
                    const GroupIcon = METHOD_ICONS[group.icon] || Wallet;
                    return (
                        <div key={group.group} className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-soft)] overflow-hidden">
                            <div className="px-6 py-4 bg-[var(--bg-surface)]/80 border-b border-[var(--border-soft)] flex items-center gap-3">
                                <GroupIcon size={20} className="text-purple-400" />
                                <h3 className="text-white font-semibold">{group.group}</h3>
                            </div>
                            <div className="divide-y divide-gray-700/50">
                                {group.methods.map((m) => {
                                    const isSelected = selectedMethod === m.id;
                                    const bankLogo = BANK_LOGOS[m.id];
                                    const walletColor = WALLET_COLORS[m.id];

                                    return (
                                        <button
                                            key={m.id}
                                            onClick={() => handleSelectMethod(m.id)}
                                            className={`w-full px-6 py-4 flex items-center gap-4 transition-all text-left cursor-pointer ${isSelected
                                                ? 'bg-purple-600/10 border-l-4 border-l-purple-500'
                                                : 'hover:bg-[var(--bg-muted)]/30 border-l-4 border-l-transparent'
                                                }`}
                                        >
                                            {/* Icon/Logo */}
                                            {bankLogo ? (
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ backgroundColor: bankLogo.color }}>
                                                    {bankLogo.label}
                                                </div>
                                            ) : walletColor ? (
                                                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: walletColor }}>
                                                    <Wallet size={18} className="text-white" />
                                                </div>
                                            ) : m.id === 'qris' ? (
                                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-red-500 flex items-center justify-center shrink-0">
                                                    <QrCode size={18} className="text-white" />
                                                </div>
                                            ) : (
                                                <div className="w-10 h-10 rounded-xl bg-[var(--bg-muted)] flex items-center justify-center shrink-0">
                                                    <Wallet size={18} className="text-[var(--text-primary)]" />
                                                </div>
                                            )}

                                            <div className="flex-1 min-w-0">
                                                <p className="text-white font-medium">{m.name}</p>
                                                <p className="text-[var(--text-secondary)] text-xs truncate">{m.description}</p>
                                            </div>

                                            {isSelected ? (
                                                <div className="w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center shrink-0">
                                                    <CheckCircle size={14} className="text-white" />
                                                </div>
                                            ) : (
                                                <ChevronRight size={18} className="text-[var(--text-muted)] shrink-0" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {error && (
                <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                    {error}
                </div>
            )}

            {/* CTA */}
            <button
                onClick={handleCreateInvoice}
                disabled={!selectedMethod || processing}
                className="mt-8 w-full py-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition-all shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
                <ShieldCheck size={20} />
                {processing ? 'Membuat Invoice...' : 'Lanjutkan Pembayaran'}
            </button>
        </div>
    );
}
