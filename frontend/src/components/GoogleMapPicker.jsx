import { useState, useEffect, useRef } from 'react';
import { MapPin, Search, AlertCircle } from 'lucide-react';

export default function GoogleMapPicker({ location, latitude, longitude, onChange }) {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const mapRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const markerRef = useRef(null);
    const [mapError, setMapError] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (!apiKey || !mapRef.current) return;

        let isMounted = true;
        const initMap = () => {
            if (!window.google?.maps || !mapRef.current || !isMounted) return;
            const defaultLat = latitude ? parseFloat(latitude) : -6.2088;
            const defaultLng = longitude ? parseFloat(longitude) : 106.8456;
            const center = { lat: defaultLat, lng: defaultLng };

            const map = new window.google.maps.Map(mapRef.current, {
                center,
                zoom: latitude && longitude ? 15 : 11,
            });
            mapInstanceRef.current = map;

            const marker = new window.google.maps.Marker({
                position: center,
                map,
                draggable: true,
            });
            markerRef.current = marker;

            const updatePosition = (latLng) => {
                const lat = Number(latLng.lat().toFixed(7));
                const lng = Number(latLng.lng().toFixed(7));
                onChange({ latitude: lat, longitude: lng });
            };

            map.addListener('click', (e) => {
                marker.setPosition(e.latLng);
                updatePosition(e.latLng);
            });

            marker.addListener('dragend', (e) => {
                updatePosition(e.latLng);
            });
        };

        if (window.google?.maps) {
            initMap();
        } else {
            const existingScript = document.getElementById('google-maps-script');
            if (!existingScript) {
                const script = document.createElement('script');
                script.id = 'google-maps-script';
                script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
                script.async = true;
                script.onload = initMap;
                script.onerror = () => { if (isMounted) setMapError(true); };
                document.head.appendChild(script);
            } else {
                existingScript.addEventListener('load', initMap);
            }
        }

        return () => { isMounted = false; };
    }, [apiKey]);

    const handleSearch = () => {
        if (!searchQuery.trim() || !window.google?.maps || !mapInstanceRef.current) return;
        const geocoder = new window.google.maps.Geocoder();
        geocoder.geocode({ address: searchQuery }, (results, status) => {
            if (status === 'OK' && results[0]) {
                const loc = results[0].geometry.location;
                mapInstanceRef.current.setCenter(loc);
                mapInstanceRef.current.setZoom(15);
                if (markerRef.current) markerRef.current.setPosition(loc);
                onChange({
                    location: results[0].formatted_address,
                    latitude: Number(loc.lat().toFixed(7)),
                    longitude: Number(loc.lng().toFixed(7)),
                });
            }
        });
    };

    return (
        <div className="space-y-3">
            {apiKey && !mapError ? (
                <>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                placeholder="Cari lokasi di Google Maps..."
                                className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-soft)] text-[var(--text-primary)]"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleSearch}
                            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--color-primary)] text-white"
                        >
                            Cari
                        </button>
                    </div>
                    <div ref={mapRef} className="w-full h-56 rounded-xl border border-[var(--border-soft)] overflow-hidden" />
                    <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                        <MapPin size={12} /> Klik peta atau geser pin untuk memilih titik koordinat event.
                    </p>
                </>
            ) : (
                <div className="p-3 rounded-xl text-xs flex items-center gap-2 bg-[var(--bg-muted)] border border-[var(--border-soft)] text-[var(--text-secondary)]">
                    <AlertCircle size={14} className="shrink-0 text-amber-400" />
                    <span>Peta interaktif tidak aktif (VITE_GOOGLE_MAPS_API_KEY belum diatur). Alamat tetap dapat diisi manual.</span>
                </div>
            )}

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">Latitude (Opsional)</label>
                    <input
                        type="number"
                        step="any"
                        value={latitude ?? ''}
                        onChange={(e) => onChange({ latitude: e.target.value })}
                        placeholder="-6.2088"
                        className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-soft)] text-[var(--text-primary)]"
                    />
                </div>
                <div>
                    <label className="block text-xs text-[var(--text-muted)] mb-1">Longitude (Opsional)</label>
                    <input
                        type="number"
                        step="any"
                        value={longitude ?? ''}
                        onChange={(e) => onChange({ longitude: e.target.value })}
                        placeholder="106.8456"
                        className="w-full px-3 py-2 rounded-xl text-sm bg-[var(--bg-muted)] border border-[var(--border-soft)] text-[var(--text-primary)]"
                    />
                </div>
            </div>
        </div>
    );
}
