import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, ArrowRight } from 'lucide-react';
import { assetUrl } from '../utils/url';
import { formatEventPrice } from '../utils/price';

export default function EventCard({ event, badge, className = '' }) {
    const posterSrc = assetUrl(event.poster);

    return (
        <Link
            to={`/events/${event.slug}`}
            className={`group rounded-2xl overflow-hidden border flex flex-col transition-transform duration-200 hover:-translate-y-1 ${className}`}
            style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-soft)',
                boxShadow: 'var(--shadow-sm)',
            }}
        >
            <div className="aspect-[16/10] w-full overflow-hidden relative" style={{ backgroundColor: 'var(--bg-muted)' }}>
                {posterSrc ? (
                    <img
                        src={posterSrc}
                        alt={event.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <Ticket size={36} style={{ color: 'var(--text-muted)' }} />
                    </div>
                )}
                {event.category?.name && (
                    <span
                        className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-semibold backdrop-blur-md"
                        style={{ backgroundColor: 'var(--bg-surface-80)', color: 'var(--text-primary)' }}
                    >
                        {event.category.name}
                    </span>
                )}
                {badge && (
                    <span
                        className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white"
                        style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                        {badge}
                    </span>
                )}
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                    <h3
                        className="text-base font-bold line-clamp-2 mb-2 group-hover:text-[var(--color-primary)]"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {event.title}
                    </h3>
                    <div className="space-y-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        <p className="flex items-center gap-1.5">
                            <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
                            <span>
                                {new Date(event.date).toLocaleDateString('id-ID', {
                                    weekday: 'short',
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                })}
                            </span>
                        </p>
                        <p className="flex items-center gap-1.5 line-clamp-1">
                            <MapPin size={14} style={{ color: 'var(--color-primary)' }} />
                            <span className="truncate">{event.location}</span>
                        </p>
                    </div>
                </div>

                <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--border-softer)' }}>
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                        {formatEventPrice(event)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--color-primary)' }}>
                        <span>Lihat Detail</span>
                        <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>
            </div>
        </Link>
    );
}
