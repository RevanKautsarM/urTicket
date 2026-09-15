import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell
} from 'recharts';
import analyticsService from '../../services/analyticsService';
import {
    TrendingUp, Users, Ticket, Calendar, DollarSign, CheckSquare, ArrowRight, RotateCcw
} from 'lucide-react';

const COLORS = ['#a855f7', '#ec4899', '#6366f1', '#22d3ee', '#f59e0b'];

const formatRupiah = (value) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

function KpiCard({ icon: Icon, label, value, color, sub }) {
    return (
        <div className={`bg-gray-800 rounded-2xl border border-gray-700 p-6 flex items-start gap-4 hover:border-${color}-500/40 transition-colors`}>
            <div className={`w-12 h-12 rounded-xl bg-${color}-500/10 flex items-center justify-center shrink-0`}>
                <Icon size={24} className={`text-${color}-400`} />
            </div>
            <div>
                <p className="text-gray-400 text-sm mb-1">{label}</p>
                <p className="text-2xl font-bold text-white">{value}</p>
                {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
            </div>
        </div>
    );
}

const CustomTooltipRevenue = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 shadow-xl">
                <p className="text-gray-400 text-xs mb-2">{label}</p>
                <p className="text-purple-400 font-bold text-sm">{formatRupiah(payload[0]?.value)}</p>
                <p className="text-gray-300 text-xs">{payload[1]?.value} pesanan</p>
            </div>
        );
    }
    return null;
};

export default function AdminDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [resetting, setResetting] = useState(false);

    const fetchAnalytics = () => {
        setLoading(true);
        analyticsService.getAnalytics()
            .then(res => setData(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const handleResetDemo = async () => {
        if (!window.confirm('Apakah Anda yakin ingin mereset semua data transaksi & pembelian ke setelan awal demo?')) {
            return;
        }

        setResetting(true);
        try {
            await analyticsService.resetDemo();
            alert('Data transaksi demo berhasil direset!');
            fetchAnalytics();
        } catch (error) {
            console.error(error);
            alert('Gagal mereset data demo.');
        } finally {
            setResetting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-400">Memuat data analytics...</p>
                </div>
            </div>
        );
    }

    if (!data) return <div className="text-center py-20 text-gray-500">Gagal memuat data.</div>;

    const { kpi, top_events, revenue_chart, recent_orders } = data;

    return (
        <div className="space-y-8 pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
                    <p className="text-gray-400 mt-1">Ringkasan performa & analytics urTicket</p>
                </div>
                <div className="flex gap-3 flex-wrap">
                    <button
                        onClick={handleResetDemo}
                        disabled={resetting}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-300 text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                        <RotateCcw size={16} className={resetting ? 'animate-spin' : ''} />
                        {resetting ? 'Resetting...' : 'Reset Demo'}
                    </button>
                    <Link to="/admin/events/create" className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors">
                        + Buat Event
                    </Link>
                </div>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <KpiCard
                    icon={DollarSign}
                    label="Total Pendapatan"
                    value={formatRupiah(kpi.total_revenue)}
                    color="purple"
                    sub="Dari semua pesanan paid"
                />
                <KpiCard
                    icon={TrendingUp}
                    label="Total Pesanan"
                    value={kpi.total_orders.toLocaleString('id-ID')}
                    color="pink"
                    sub="Status: paid"
                />
                <KpiCard
                    icon={Ticket}
                    label="Tiket Terjual"
                    value={kpi.total_tickets_sold.toLocaleString('id-ID')}
                    color="indigo"
                    sub={`${kpi.checked_in_tickets} sudah check-in`}
                />
                <KpiCard
                    icon={Calendar}
                    label="Total Event"
                    value={kpi.total_events.toLocaleString('id-ID')}
                    color="cyan"
                    sub="Semua status event"
                />
                <KpiCard
                    icon={Users}
                    label="Total User"
                    value={kpi.total_users.toLocaleString('id-ID')}
                    color="amber"
                    sub="Terdaftar via Google"
                />
                <KpiCard
                    icon={CheckSquare}
                    label="Check-in"
                    value={kpi.checked_in_tickets.toLocaleString('id-ID')}
                    color="green"
                    sub={`dari ${kpi.total_tickets_sold} tiket terjual`}
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                {/* Revenue Chart (full width on XL) */}
                <div className="xl:col-span-2 bg-gray-800 rounded-2xl border border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-white mb-1">Pendapatan per Bulan</h2>
                    <p className="text-sm text-gray-400 mb-6">12 bulan terakhir</p>
                    {revenue_chart.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <AreaChart data={revenue_chart} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                                <defs>
                                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                <XAxis dataKey="label" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis
                                    tick={{ fill: '#9ca3af', fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    tickFormatter={(v) => `${(v / 1000000).toFixed(0)}Jt`}
                                />
                                <Tooltip content={<CustomTooltipRevenue />} />
                                <Area type="monotone" dataKey="revenue" stroke="#a855f7" strokeWidth={2.5} fill="url(#revenueGradient)" />
                                <Area type="monotone" dataKey="orders" stroke="#ec4899" strokeWidth={2} fill="none" strokeDasharray="4 2" />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center text-gray-500">
                            Belum ada data pendapatan
                        </div>
                    )}
                </div>

                {/* Top Events Bar Chart */}
                <div className="bg-gray-800 rounded-2xl border border-gray-700 p-6">
                    <h2 className="text-lg font-bold text-white mb-1">Event Terpopuler</h2>
                    <p className="text-sm text-gray-400 mb-6">Berdasarkan jumlah pesanan</p>
                    {top_events.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={top_events} layout="vertical" margin={{ top: 5, right: 20, left: 5, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                                <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                                <YAxis
                                    dataKey="title"
                                    type="category"
                                    tick={{ fill: '#9ca3af', fontSize: 10 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={90}
                                    tickFormatter={(v) => v.length > 12 ? v.slice(0, 12) + '…' : v}
                                />
                                <Tooltip
                                    cursor={{ fill: 'rgba(168,85,247,0.05)' }}
                                    contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 12 }}
                                    labelStyle={{ color: '#fff', fontWeight: 'bold', marginBottom: 4 }}
                                    itemStyle={{ color: '#a855f7' }}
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
                        <div className="h-[280px] flex items-center justify-center text-gray-500">
                            Belum ada data event
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Orders Table */}
            <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-5 border-b border-gray-700">
                    <div>
                        <h2 className="text-lg font-bold text-white">Pesanan Terbaru</h2>
                        <p className="text-sm text-gray-400">10 transaksi paid terkini</p>
                    </div>
                    <Link to="/admin/events" className="flex items-center gap-1.5 text-sm text-purple-400 hover:text-purple-300 transition-colors font-medium">
                        Kelola Event <ArrowRight size={14} />
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    {recent_orders.length > 0 ? (
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-700/50">
                                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">No. Pesanan</th>
                                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">Pembeli</th>
                                    <th className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">Event</th>
                                    <th className="text-center text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">Tiket</th>
                                    <th className="text-right text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">Total</th>
                                    <th className="text-right text-xs font-semibold text-gray-400 uppercase tracking-wider px-6 py-4">Tanggal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700/50">
                                {recent_orders.map((order) => (
                                    <tr key={order.id} className="hover:bg-gray-700/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <span className="font-mono text-xs text-purple-300 bg-purple-500/10 px-2 py-1 rounded-md">
                                                {order.order_number}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {order.user?.avatar ? (
                                                    <img src={order.user.avatar} alt="" className="w-7 h-7 rounded-full object-cover" />
                                                ) : (
                                                    <div className="w-7 h-7 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs font-bold">
                                                        {order.user?.name?.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <span className="text-sm text-white">{order.user?.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-gray-300 line-clamp-1 max-w-[180px]">{order.event?.title}</span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="text-sm text-gray-300">{order.quantity}x</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-sm font-semibold text-green-400">{formatRupiah(order.total_price)}</span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-xs text-gray-400">
                                                {new Date(order.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="py-16 text-center text-gray-500">
                            Belum ada pesanan yang masuk.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
