import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';
import analyticsService from '../../services/analyticsService';
import api from '../../services/api';
import {
    TrendingUp, Users, Ticket, Calendar, DollarSign, CheckSquare, ArrowRight, Plus
} from 'lucide-react';

const COLORS = ['#380000', '#7c3aed', '#6366f1', '#22d3ee', '#f59e0b'];

const formatRupiah = (value) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

function KpiCard({ icon: Icon, label, value, sub, accentColor = '#380000' }) {
    return (
        <div className="rounded-2xl border p-6 flex items-start gap-4 transition-all hover:shadow-md"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: accentColor + '18' }}>
                <Icon size={22} style={{ color: accentColor }} />
            </div>
            <div>
                <p className="text-sm mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</p>
                <p className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
                {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
            </div>
        </div>
    );
}

const CustomTooltipRevenue = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="rounded-xl px-4 py-3 shadow-xl border"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>{label}</p>
                <p className="font-bold text-sm" style={{ color: '#380000' }}>{formatRupiah(payload[0]?.value)}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{payload[1]?.value} pesanan</p>
            </div>
        );
    }
    return null;
};

export default function AdminDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const [commissionRate, setCommissionRate] = useState(0);
    const [savingCommission, setSavingCommission] = useState(false);
    const [commissionMsg, setCommissionMsg] = useState('');

    const fetchAnalytics = () => {
        setLoading(true);
        Promise.all([
            analyticsService.getAnalytics(),
            api.get('/admin/settings/commission').catch(() => ({ data: { commission_percentage: 0 } })),
        ])
            .then(([analyticsRes, commRes]) => {
                setData(analyticsRes.data);
                setCommissionRate(commRes.data.commission_percentage ?? 0);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const handleSaveCommission = async (e) => {
        e.preventDefault();
        setSavingCommission(true);
        setCommissionMsg('');
        try {
            const res = await api.put('/admin/settings/commission', {
                commission_percentage: parseFloat(commissionRate) || 0,
            });
            setCommissionRate(res.data.commission_percentage);
            setCommissionMsg('Persentase komisi berhasil disimpan.');
        } catch {
            setCommissionMsg('Gagal menyimpan persentase komisi.');
        } finally {
            setSavingCommission(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin mx-auto mb-4"
                        style={{ borderColor: 'var(--border-soft)', borderTopColor: '#380000' }}></div>
                    <p style={{ color: 'var(--text-muted)' }}>Memuat data analytics...</p>
                </div>
            </div>
        );
    }

    if (!data) return <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>Gagal memuat data.</div>;

    const { kpi, top_events, revenue_chart, recent_orders } = data;

    return (
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>Dashboard Admin</h1>
                    <p className="mt-1.5 text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Ringkasan performa dan metrik utama aplikasi</p>
                </div>

                <div className="flex gap-3">
                    <Link to="/admin/events/create"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90"
                        style={{ backgroundColor: 'var(--color-primary)' }}>
                        <Plus size={16} /> Buat Konser
                    </Link>
                </div>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <KpiCard icon={DollarSign} label="Total Pendapatan" value={formatRupiah(kpi.total_revenue)} sub="Dari semua pesanan paid" accentColor="#380000" />
                <KpiCard icon={TrendingUp} label="Total Pesanan" value={kpi.total_orders.toLocaleString('id-ID')} sub="Status: paid" accentColor="#7c3aed" />
                <KpiCard icon={Ticket} label="Tiket Terjual" value={kpi.total_tickets_sold.toLocaleString('id-ID')} sub={`${kpi.checked_in_tickets} sudah check-in`} accentColor="#6366f1" />
                <KpiCard icon={Calendar} label="Total Konser" value={kpi.total_events.toLocaleString('id-ID')} sub="Semua status konser" accentColor="#22d3ee" />
                <KpiCard icon={Users} label="Total User" value={kpi.total_users.toLocaleString('id-ID')} sub="Total pengguna terdaftar" accentColor="#f59e0b" />
                <KpiCard icon={CheckSquare} label="Check-in" value={kpi.checked_in_tickets.toLocaleString('id-ID')} sub={`dari ${kpi.total_tickets_sold} tiket terjual`} accentColor="#10b981" />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 rounded-2xl border p-6"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Pendapatan per Bulan</h2>
                    <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>12 bulan terakhir</p>
                    {revenue_chart.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <AreaChart data={revenue_chart} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                                <defs>
                                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#380000" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#380000" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="label" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}Jt`} />
                                <Tooltip content={<CustomTooltipRevenue />} />
                                <Area type="monotone" dataKey="revenue" stroke="#380000" strokeWidth={2.5} fill="url(#revenueGradient)" />
                                <Area type="monotone" dataKey="orders" stroke="#7c3aed" strokeWidth={2} fill="none" strokeDasharray="4 2" />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>Belum ada data pendapatan</div>
                    )}
                </div>

                <div className="rounded-2xl border p-6"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Komisi Platform</h2>
                            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                Total Komisi: <span className="font-bold text-amber-500">{formatRupiah(kpi.total_commission ?? 0)}</span>
                                {' · '}
                                Pendapatan Bersih Organizer: <span className="font-bold text-emerald-500">{formatRupiah(kpi.total_net_revenue ?? 0)}</span>
                            </p>
                        </div>
                        <form onSubmit={handleSaveCommission} className="flex items-center gap-2">
                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.1"
                                value={commissionRate}
                                onChange={(e) => setCommissionRate(e.target.value)}
                                className="w-24 px-3 py-2 rounded-xl text-sm border"
                                style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-soft)', color: 'var(--text-primary)' }}
                            />
                            <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>%</span>
                            <button
                                type="submit"
                                disabled={savingCommission}
                                className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#380000] hover:opacity-90 disabled:opacity-50"
                            >
                                {savingCommission ? 'Menyimpan...' : 'Simpan Komisi'}
                            </button>
                        </form>
                    </div>
                    {commissionMsg && (
                        <p className="text-xs mt-2 text-emerald-500 font-medium">{commissionMsg}</p>
                    )}
                </div>

                <div className="rounded-2xl border p-6"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                    <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Konser Terpopuler</h2>
                    <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Berdasarkan jumlah pesanan</p>
                    {top_events.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={top_events} layout="vertical" margin={{ top: 5, right: 20, left: 5, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                                <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis dataKey="title" type="category" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} width={90} tickFormatter={(v) => v.length > 12 ? v.slice(0, 12) + '...' : v} />
                                <Tooltip
                                    cursor={{ fill: 'rgba(56,0,0,0.05)' }}
                                    contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-soft)', borderRadius: 12 }}
                                    formatter={(v) => [`${v} pesanan`]}
                                />
                                <Bar dataKey="orders_count" radius={[0, 6, 6, 0]}>
                                    {top_events.map((_, i) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>Belum ada data konser</div>
                    )}
                </div>
            </div>

            {/* Recent Orders Table */}
            <div className="rounded-2xl border overflow-hidden"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-soft)' }}>
                <div className="flex items-center justify-between px-6 py-5 border-b" style={{ borderColor: 'var(--border-soft)' }}>
                    <div>
                        <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Pesanan Terbaru</h2>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>10 transaksi paid terkini</p>
                    </div>
                    <Link to="/admin/events" className="flex items-center gap-1.5 text-sm font-medium transition-colors hover:opacity-80"
                        style={{ color: 'var(--color-primary)' }}>
                        Kelola Konser <ArrowRight size={14} />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    {recent_orders.length > 0 ? (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b" style={{ borderColor: 'var(--border-soft)' }}>
                                    <th className="text-left text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>No. Pesanan</th>
                                    <th className="text-left text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>Pembeli</th>
                                    <th className="text-left text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>Konser</th>
                                    <th className="text-center text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>Tiket</th>
                                    <th className="text-right text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>Total</th>
                                    <th className="text-right text-xs font-semibold uppercase tracking-wider px-6 py-4" style={{ color: 'var(--text-muted)' }}>Tanggal</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent_orders.map((order) => (
                                    <tr key={order.id} className="border-b transition-colors hover:bg-black/5" style={{ borderColor: 'var(--border-softer)' }}>
                                        <td className="px-6 py-4">
                                            <span className="font-mono text-xs px-2 py-1 rounded-md bg-red-50 text-red-900">{order.order_number}</span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {order.user?.avatar ? (
                                                    <img src={order.user.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: 'var(--color-primary)' }}>
                                                        {order.user?.name?.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{order.user?.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm line-clamp-1 max-w-[180px]" style={{ color: 'var(--text-secondary)' }}>{order.event?.title}</span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{order.quantity}x</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-sm font-semibold text-green-600">{formatRupiah(order.total_price)}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                                {new Date(order.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="py-16 text-center" style={{ color: 'var(--text-muted)' }}>Belum ada pesanan yang masuk.</div>
                    )}
                </div>
            </div>
        </div>
    );
}
