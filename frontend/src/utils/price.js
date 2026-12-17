export function formatEventPrice(event) {
    if (!event) return 'Cek harga';

    if (Array.isArray(event.tiers) && event.tiers.length > 0) {
        const prices = event.tiers
            .map((t) => Number(t.price))
            .filter((p) => !Number.isNaN(p));

        if (prices.length === 0) return 'Cek harga';

        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);

        if (minPrice === 0) return 'Gratis';
        if (prices.length > 1 && minPrice !== maxPrice) {
            return `Mulai Rp ${minPrice.toLocaleString('id-ID')}`;
        }
        return `Rp ${minPrice.toLocaleString('id-ID')}`;
    }

    if (event.price === null || event.price === undefined || event.price === '') {
        return 'Cek harga';
    }

    const p = Number(event.price);
    if (Number.isNaN(p)) return 'Cek harga';
    if (p === 0) return 'Gratis';
    return `Rp ${p.toLocaleString('id-ID')}`;
}
