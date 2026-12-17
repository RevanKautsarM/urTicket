import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import eventService from '../../../services/eventService';
import GoogleMapPicker from '../../../components/GoogleMapPicker';
import { Plus, Trash2, Crown, Star, Zap, Ticket } from 'lucide-react';

const TIER_PRESETS = [
    { name: 'Regular', description: 'Akses area utama event', icon: Ticket },
    { name: 'VIP', description: 'Akses area VIP + meet & greet', icon: Crown },
    { name: 'Premium', description: 'Semua benefit VIP + merchandise eksklusif', icon: Star },
    { name: 'Early Bird', description: 'Harga spesial untuk pendaftar awal', icon: Zap },
];

const formatRupiah = (n) => {
    const num = Number(n);
    if (!n || isNaN(num) || num === 0) return '';
    if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}rb`;
    return `${num}`;
};

export default function EventForm({ scope = 'admin' }) {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [useTiers, setUseTiers] = useState(false);
    const [tiers, setTiers] = useState([]);
    const [form, setForm] = useState({
        title: '',
        category_id: '',
        description: '',
        date: '',
        location: '',
        google_maps_url: '',
        latitude: '',
        longitude: '',
        price: '',
        quota: '',
        status: 'draft',
        poster: null,
    });

    useEffect(() => {
        fetchCategories();
        if (isEdit) {
            fetchEvent();
        }
    }, [id]);

    const fetchCategories = async () => {
        try {
            const res = await eventService.getCategories();
            setCategories(res.data.categories);
        } catch (error) {
            console.error('Failed to fetch categories', error);
        }
    };

    const fetchEvent = async () => {
        try {
            const res = await eventService.getAdmin(id, scope);
            const evt = res.data.event;
            setForm({
                title: evt.title,
                category_id: evt.category_id,
                description: evt.description,
                date: evt.date ? evt.date.substring(0, 16) : '',
                location: evt.location,
                google_maps_url: evt.google_maps_url ?? '',
                latitude: evt.latitude ?? '',
                longitude: evt.longitude ?? '',
                price: evt.price,
                quota: evt.quota,
                status: evt.status,
                poster: null,
            });
            // Load tiers if exist
            if (evt.tiers && evt.tiers.length > 0) {
                setUseTiers(true);
                setTiers(evt.tiers.map(t => ({
                    id: t.id,
                    name: t.name,
                    description: t.description || '',
                    price: t.price,
                    quota: t.quota,
                })));
            }
        } catch (error) {
            console.error('Failed to fetch event', error);
        }
    };

    const handleChange = (e) => {
        if (e.target.name === 'poster') {
            setForm({ ...form, poster: e.target.files[0] });
        } else {
            setForm({ ...form, [e.target.name]: e.target.value });
        }
        setErrors({ ...errors, [e.target.name]: '' });
    };

    // Tier management
    const addTier = () => {
        setTiers([...tiers, { name: '', description: '', price: '', quota: '' }]);
    };

    const addPresetTier = (preset) => {
        setTiers([...tiers, { name: preset.name, description: preset.description, price: '', quota: '' }]);
    };

    const updateTier = (index, field, value) => {
        const updated = [...tiers];
        updated[index] = { ...updated[index], [field]: value };
        setTiers(updated);
    };

    const removeTier = (index) => {
        setTiers(tiers.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrors({});

        const formData = new FormData();
        Object.keys(form).forEach(key => {
            if (form[key] !== null && form[key] !== '') {
                formData.append(key, form[key]);
            }
        });

        // Append tiers as JSON
        if (useTiers && tiers.length > 0) {
            formData.append('tiers', JSON.stringify(tiers));
        }

        try {
            if (isEdit) {
                await eventService.updateAdmin(id, formData, scope);
            } else {
                await eventService.createAdmin(formData, scope);
            }
            navigate(`/${scope}/events`);
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || {});
            } else {
                alert(err.response?.data?.message || 'Terjadi kesalahan saat menyimpan data.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-white">
                    {isEdit ? 'Edit Event' : 'Tambah Event Baru'}
                </h1>
            </div>

            <form onSubmit={handleSubmit} className="bg-gray-800 rounded-xl border border-gray-700 p-6 space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Judul */}
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-1">Nama Event</label>
                        <input type="text" name="title" value={form.title} onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none" />
                        {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title[0]}</p>}
                    </div>

                    {/* Kategori */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Kategori</label>
                        <select name="category_id" value={form.category_id} onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none">
                            <option value="">-- Pilih Kategori --</option>
                            {categories.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                        {errors.category_id && <p className="text-red-400 text-xs mt-1">{errors.category_id[0]}</p>}
                    </div>

                    {/* Tanggal */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Tanggal & Waktu</label>
                        <input type="datetime-local" name="date" value={form.date} onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none" />
                        {errors.date && <p className="text-red-400 text-xs mt-1">{errors.date[0]}</p>}
                    </div>

                    {/* Lokasi & Google Maps */}
                    <div className="col-span-1 md:col-span-2 space-y-3">
                        <label className="block text-sm font-medium text-gray-300 mb-1">Lokasi</label>
                        <input type="text" name="location" value={form.location} onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none" />
                        {errors.location && <p className="text-red-400 text-xs mt-1">{errors.location[0]}</p>}
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-1">Google Maps Share Link (Opsional)</label>
                            <input
                                type="url"
                                name="google_maps_url"
                                value={form.google_maps_url}
                                onChange={handleChange}
                                placeholder="https://maps.app.goo.gl/..."
                                pattern="https://(maps\.app\.goo\.gl/.+|(www\.)?google\.com/maps.*|maps\.google\.com/.*)"
                                title="Gunakan link HTTPS Google Maps yang valid (maps.app.goo.gl, google.com/maps, atau maps.google.com)"
                                className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                            />
                            {errors.google_maps_url && <p className="text-red-400 text-xs mt-1">{errors.google_maps_url[0]}</p>}
                        </div>
                        <GoogleMapPicker
                            location={form.location}
                            latitude={form.latitude}
                            longitude={form.longitude}
                            onChange={(updates) => setForm(prev => ({ ...prev, ...updates }))}
                        />
                    </div>



                    {/* Tier Toggle */}
                    <div className="col-span-1 md:col-span-2">
                        <div className="flex items-center justify-between p-4 rounded-xl bg-gray-900/50 border border-gray-700">
                            <div>
                                <p className="text-white font-semibold">Multi-Tier Tiket</p>
                                <p className="text-gray-400 text-sm">Aktifkan untuk membuat beberapa tipe tiket (VIP, Regular, dll.)</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setUseTiers(!useTiers);
                                    if (!useTiers && tiers.length === 0) {
                                        // Add default tiers
                                        setTiers([
                                            { name: 'Regular', description: 'Akses area utama event', price: '', quota: '' },
                                            { name: 'VIP', description: 'Akses area VIP + benefit tambahan', price: '', quota: '' },
                                        ]);
                                    }
                                }}
                                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                                    useTiers ? 'bg-purple-600' : 'bg-gray-600'
                                }`}
                            >
                                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                                    useTiers ? 'translate-x-6' : 'translate-x-1'
                                }`} />
                            </button>
                        </div>
                    </div>

                    {/* Single Price/Quota (when tiers disabled) */}
                    {!useTiers && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Harga (Rp)</label>
                                <input type="number" name="price" value={form.price} onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none" />
                                {form.price && Number(form.price) > 0 && !errors.price && (
                                    <p className="text-purple-400 text-xs mt-1">= Rp {formatRupiah(form.price)}</p>
                                )}
                                {errors.price && <p className="text-red-400 text-xs mt-1">{errors.price[0]}</p>}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-1">Kuota Tiket</label>
                                <input type="number" name="quota" value={form.quota} onChange={handleChange}
                                    className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none" />
                                {errors.quota && <p className="text-red-400 text-xs mt-1">{errors.quota[0]}</p>}
                            </div>
                        </>
                    )}

                    {/* Multi-Tier Editor */}
                    {useTiers && (
                        <div className="col-span-1 md:col-span-2 space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="block text-sm font-medium text-gray-300">Tipe Tiket ({tiers.length})</label>
                                <div className="flex gap-2">
                                    {TIER_PRESETS.filter(p => !tiers.some(t => t.name === p.name)).map(preset => {
                                        const Icon = preset.icon;
                                        return (
                                            <button
                                                key={preset.name}
                                                type="button"
                                                onClick={() => addPresetTier(preset)}
                                                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs transition-colors"
                                                title={`Tambah ${preset.name}`}
                                            >
                                                <Icon size={12} />
                                                + {preset.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {tiers.map((tier, index) => (
                                <div key={index} className="bg-gray-900/50 rounded-xl border border-gray-700 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-purple-400 text-xs font-semibold">TIER {index + 1}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeTier(index)}
                                            className="text-red-400 hover:text-red-300 p-1 rounded transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs text-gray-400 mb-1">Nama Tier</label>
                                            <input
                                                type="text"
                                                value={tier.name}
                                                onChange={(e) => updateTier(index, 'name', e.target.value)}
                                                placeholder="contoh: VIP, Regular..."
                                                className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-400 mb-1">Deskripsi (Opsional)</label>
                                            <input
                                                type="text"
                                                value={tier.description}
                                                onChange={(e) => updateTier(index, 'description', e.target.value)}
                                                placeholder="Benefit tier ini..."
                                                className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-400 mb-1">Harga (Rp)</label>
                                            <input
                                                type="number"
                                                value={tier.price}
                                                min="1"
                                                onChange={(e) => updateTier(index, 'price', e.target.value)}
                                                placeholder="150000"
                                                className={`w-full px-3 py-2 rounded-lg bg-gray-700 border text-white text-sm focus:ring-2 focus:ring-purple-500 outline-none ${errors[`tiers.${index}.price`] ? 'border-red-500' : 'border-gray-600'}`}
                                            />
                                            {tier.price && Number(tier.price) > 0 && !errors[`tiers.${index}.price`] && (
                                                <p className="text-purple-400 text-xs mt-1">= Rp {formatRupiah(tier.price)}</p>
                                            )}
                                            {errors[`tiers.${index}.price`] && <p className="text-red-400 text-xs mt-1">{errors[`tiers.${index}.price`][0]}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs text-gray-400 mb-1">Kuota</label>
                                            <input
                                                type="number"
                                                value={tier.quota}
                                                min="1"
                                                onChange={(e) => updateTier(index, 'quota', e.target.value)}
                                                placeholder="100"
                                                className={`w-full px-3 py-2 rounded-lg bg-gray-700 border text-white text-sm focus:ring-2 focus:ring-purple-500 outline-none ${errors[`tiers.${index}.quota`] ? 'border-red-500' : 'border-gray-600'}`}
                                            />
                                            {errors[`tiers.${index}.quota`] && <p className="text-red-400 text-xs mt-1">{errors[`tiers.${index}.quota`][0]}</p>}
                                        </div>
                                    </div>
                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={addTier}
                                className="w-full py-3 rounded-xl border-2 border-dashed border-gray-600 hover:border-purple-500 text-gray-400 hover:text-purple-400 font-medium transition-all flex items-center justify-center gap-2"
                            >
                                <Plus size={18} />
                                Tambah Tier Baru
                            </button>
                        </div>
                    )}

                    {/* Status */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                        <select name="status" value={form.status} onChange={handleChange}
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none">
                            <option value="draft">Draft</option>
                            <option value="published">Published</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                        {errors.status && <p className="text-red-400 text-xs mt-1">{errors.status[0]}</p>}
                    </div>

                    {/* Poster */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                            Poster {isEdit && '(Kosongkan jika tidak diubah)'}
                        </label>
                        <input type="file" name="poster" onChange={handleChange} accept="image/*"
                            className="w-full px-4 py-1.5 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white" />
                        {errors.poster && <p className="text-red-400 text-xs mt-1">{errors.poster[0]}</p>}
                    </div>

                    {/* Deskripsi */}
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-1">Deskripsi Lengkap</label>
                        <textarea name="description" value={form.description} onChange={handleChange} rows="4"
                            className="w-full px-4 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white focus:ring-2 focus:ring-purple-500 outline-none"></textarea>
                        {errors.description && <p className="text-red-400 text-xs mt-1">{errors.description[0]}</p>}
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                    <button type="button" onClick={() => navigate('/admin/events')} className="px-5 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white font-medium transition-colors">
                        Batal
                    </button>
                    <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium transition-colors disabled:opacity-50">
                        {loading ? 'Menyimpan...' : 'Simpan Event'}
                    </button>
                </div>
            </form>
        </div>
    );
}

