import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

async function generateLocalToken(secretKey, windowTime) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secretKey),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(String(windowTime)));
    return Array.from(new Uint8Array(sig))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 8);
}

export default function DynamicTicketQR({ ticket, active = true, size = 'sm' }) {
    const [qrPayload, setQrPayload] = useState('');
    const [secondsLeft, setSecondsLeft] = useState(() => 30 - (Math.floor(Date.now() / 1000) % 30));

    const qrSize = size === 'lg' ? 210 : 120;
    const containerSize = size === 'lg' ? 'w-56 h-56' : 'w-32 h-32';

    useEffect(() => {
        if (!ticket?.ticket_number || !ticket?.secret_key) return;
        let isMounted = true;

        const updateQR = async () => {
            const nowSec = Math.floor(Date.now() / 1000);
            const windowTime = Math.floor(nowSec / 30);
            const remaining = 30 - (nowSec % 30);

            if (isMounted) setSecondsLeft(remaining);

            try {
                const token = await generateLocalToken(ticket.secret_key, windowTime);
                const payload = JSON.stringify({
                    ticket_number: ticket.ticket_number,
                    event_id: ticket.order?.event_id ?? ticket.order?.event?.id,
                    t: windowTime,
                    token,
                });
                if (isMounted) setQrPayload(payload);
            } catch {
                // Fallback if crypto.subtle is unavailable
            }
        };

        updateQR();
        if (!active) return;

        const timer = setInterval(updateQR, 1000);
        return () => {
            isMounted = false;
            clearInterval(timer);
        };
    }, [ticket, active]);

    if (!ticket?.secret_key || !qrPayload) {
        return (
            <div className={`${containerSize} flex items-center justify-center bg-[var(--bg-muted)] rounded`}>
                <div className="w-8 h-8 border-2 border-gray-300 border-t-purple-500 rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center gap-2">
            <div className={`${!active ? 'opacity-30 grayscale' : ''}`}>
                <QRCodeSVG value={qrPayload} size={qrSize} fgColor="#6b21a8" bgColor="#ffffff" />
            </div>
            {active && (
                <div className="w-full max-w-[180px]">
                    <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-purple-600 transition-all duration-1000 ease-linear"
                            style={{ width: `${(secondsLeft / 30) * 100}%` }}
                        />
                    </div>
                    <p className="text-[10px] text-center text-gray-500 mt-0.5">
                        Refresh dalam <span className="font-bold text-purple-600">{secondsLeft}s</span>
                    </p>
                </div>
            )}
        </div>
    );
}
