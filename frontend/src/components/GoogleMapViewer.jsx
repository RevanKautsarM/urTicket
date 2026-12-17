import { useEffect, useRef, useState } from 'react';
import { MapPin, ExternalLink } from 'lucide-react';

export default function GoogleMapViewer({ location, googleMapsUrl, latitude, longitude }) {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const mapRef = useRef(null);
    const [mapError, setMapError] = useState(false);

    const isValidGoogleMapsUrl = (url) =>
        typeof url === 'string' && /^https:\/\/(maps\.app\.goo\.gl\/.+|(www\.)?google\.com\/maps.*|maps\.google\.com\/.*)/i.test(url);

    const hasCoords = latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined && latitude !== '' && longitude !== '';
    const mapsUrl = isValidGoogleMapsUrl(googleMapsUrl)
        ? googleMapsUrl
        : hasCoords
            ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location || '')}`;

    useEffect(() => {
        if (!apiKey || !hasCoords || !mapRef.current) return;
        let isMounted = true;

        const initMap = () => {
            if (!window.google?.maps || !mapRef.current || !isMounted) return;
            const center = { lat: parseFloat(latitude), lng: parseFloat(longitude) };
            const map = new window.google.maps.Map(mapRef.current, {
                center,
                zoom: 15,
            });
            new window.google.maps.Marker({ position: center, map, title: location });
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
    }, [apiKey, hasCoords, latitude, longitude, location]);

    return (
        <div className="rounded-2xl p-4 space-y-3 bg-[var(--bg-surface)] border border-[var(--border-soft)]">
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                    <MapPin size={18} className="text-[var(--color-primary)] shrink-0 mt-0.5" />
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Lokasi Event</p>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{location}</p>
                    </div>
                </div>
                <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--color-primary)] text-white hover:opacity-90 shrink-0"
                >
                    <span>Petunjuk Arah</span>
                    <ExternalLink size={12} />
                </a>
            </div>

            {apiKey && hasCoords && !mapError && (
                <div ref={mapRef} className="w-full h-56 rounded-xl border border-[var(--border-soft)] overflow-hidden" />
            )}
        </div>
    );
}
