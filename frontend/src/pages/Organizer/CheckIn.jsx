import { useState, useCallback } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import checkInService from '../../services/checkInService';
import { CheckCircle, XCircle, QrCode, RefreshCw } from 'lucide-react';

const RESULT_STATUS = {
    IDLE: 'idle',
    SUCCESS: 'success',
    ERROR: 'error',
    LOADING: 'loading',
};

export default function CheckIn() {
    const [status, setStatus] = useState(RESULT_STATUS.IDLE);
    const [message, setMessage] = useState('');
    const [ticketInfo, setTicketInfo] = useState(null);
    const [paused, setPaused] = useState(false);
    const [manualInput, setManualInput] = useState('');

    const processTicket = useCallback(async (payload) => {
        if (status === RESULT_STATUS.LOADING || paused) return;

        setStatus(RESULT_STATUS.LOADING);
        setPaused(true);
        setTicketInfo(null);

        try {
            const res = await checkInService.scanTicket(payload);
            setStatus(RESULT_STATUS.SUCCESS);
            setMessage(res.data.message);
            setTicketInfo(res.data.ticket);
        } catch (err) {
            setStatus(RESULT_STATUS.ERROR);
            setMessage(err.response?.data?.message || 'Gagal melakukan check-in.');
            setTicketInfo(err.response?.data?.ticket || null);
        }
    }, [status, paused]);

    const handleScan = useCallback((results) => {
        if (results?.length > 0 && results[0].rawValue) {
            let rawValue = results[0].rawValue;
            // QR data is a JSON string: {"ticket_number":"TICK-...","event_id":1}
            try {
                const parsed = JSON.parse(rawValue);
                if (parsed.ticket_number) {
                    processTicket({
                        ticket_number: parsed.ticket_number,
                        event_id: parsed.event_id,
                        t: parsed.t,
                        token: parsed.token,
                    });
                }
            } catch {
                // If plain text ticket number
                processTicket(rawValue);
            }
        }
    }, [processTicket]);

    const handleReset = () => {
        setStatus(RESULT_STATUS.IDLE);
        setMessage('');
        setTicketInfo(null);
        setPaused(false);
        setManualInput('');
    };

    const handleManualSubmit = (e) => {
        e.preventDefault();
        if (manualInput.trim()) {
            processTicket(manualInput.trim());
        }
    };

    return (
        <div className="max-w-3xl mx-auto px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-1">Scan Check-in Tiket</h1>
                <p className="text-gray-400">Arahkan kamera ke QR Code pada tiket pengunjung untuk memvalidasi check-in.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Scanner Column */}
                <div className="space-y-4">
                    <div className="bg-gray-800 rounded-2xl border border-gray-700 overflow-hidden aspect-square relative">
                        {!paused ? (
                            <Scanner
                                onScan={handleScan}
                                onError={(err) => console.error(err)}
                                scanDelay={500}
                                components={{ audio: false }}
                                styles={{
                                    container: { width: '100%', height: '100%' },
                                    video: { width: '100%', height: '100%', objectFit: 'cover' },
                                }}
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-900 gap-4">
                                <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center border border-gray-700">
                                    <QrCode size={32} className="text-gray-500" />
                                </div>
                                <p className="text-gray-400 text-sm">Kamera dijeda</p>
                                <button
                                    onClick={handleReset}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors"
                                >
                                    <RefreshCw size={16} /> Scan Berikutnya
                                </button>
                            </div>
                        )}

                        {/* Scanning frame overlay */}
                        {!paused && (
                            <div className="absolute inset-0 pointer-events-none">
                                <div className="absolute inset-8 border-2 border-purple-400/60 rounded-xl">
                                    {/* Corner indicators */}
                                    <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-2 border-l-2 border-purple-400 rounded-tl-lg"></div>
                                    <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-2 border-r-2 border-purple-400 rounded-tr-lg"></div>
                                    <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-2 border-l-2 border-purple-400 rounded-bl-lg"></div>
                                    <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-2 border-r-2 border-purple-400 rounded-br-lg"></div>
                                    {/* Scan line */}
                                    <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-purple-400/50 animate-pulse"></div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Manual Input */}
                    <div className="bg-gray-800 rounded-2xl border border-gray-700 p-4">
                        <p className="text-sm text-gray-400 mb-3">Atau input nomor tiket manual:</p>
                        <form onSubmit={handleManualSubmit} className="flex gap-2">
                            <input
                                type="text"
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                                placeholder="TICK-XXXXXXXXXXXX"
                                className="flex-1 px-3 py-2.5 rounded-xl bg-gray-700 border border-gray-600 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <button type="submit" className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-semibold transition-colors">
                                Cek
                            </button>
                        </form>
                    </div>
                </div>

                {/* Result Column */}
                <div className="space-y-4">
                    {status === RESULT_STATUS.IDLE && (
                        <div className="bg-gray-800/50 rounded-2xl border border-gray-700 border-dashed h-full flex flex-col items-center justify-center p-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center mb-4">
                                <QrCode size={28} className="text-gray-500" />
                            </div>
                            <p className="text-gray-400">Hasil scan akan muncul di sini</p>
                        </div>
                    )}

                    {status === RESULT_STATUS.LOADING && (
                        <div className="bg-gray-800 rounded-2xl border border-gray-700 h-full flex flex-col items-center justify-center p-8">
                            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <p className="text-white font-semibold">Memvalidasi tiket...</p>
                        </div>
                    )}

                    {status === RESULT_STATUS.SUCCESS && (
                        <div className="bg-green-500/10 border border-green-500/30 rounded-2xl p-6 space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                                    <CheckCircle size={28} className="text-green-400" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-green-300">Check-in Berhasil!</h3>
                                    <p className="text-sm text-green-400">{message}</p>
                                </div>
                            </div>
                            
                            {ticketInfo && (
                                <div className="bg-gray-900/50 rounded-xl p-4 space-y-3 border border-green-500/20">
                                    <InfoRow label="No. Tiket" value={ticketInfo.ticket_number} mono />
                                    <InfoRow label="Pemegang" value={ticketInfo.order?.user?.name} />
                                    <InfoRow label="Status" value={<span className="px-2 py-0.5 text-xs font-bold bg-gray-500/20 text-gray-400 rounded-md uppercase">{ticketInfo.status}</span>} />
                                </div>
                            )}

                            <button onClick={handleReset} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white font-semibold text-sm transition-colors">
                                <RefreshCw size={16} /> Scan Tiket Berikutnya
                            </button>
                        </div>
                    )}

                    {status === RESULT_STATUS.ERROR && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
                                    <XCircle size={28} className="text-red-400" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-red-300">Tiket Tidak Valid</h3>
                                    <p className="text-sm text-red-400">{message}</p>
                                </div>
                            </div>

                            {ticketInfo && (
                                <div className="bg-gray-900/50 rounded-xl p-4 space-y-3 border border-red-500/20">
                                    <InfoRow label="No. Tiket" value={ticketInfo.ticket_number} mono />
                                    <InfoRow label="Pemegang" value={ticketInfo.order?.user?.name} />
                                    <InfoRow label="Status" value={<span className="px-2 py-0.5 text-xs font-bold bg-red-500/20 text-red-400 rounded-md uppercase">{ticketInfo.status}</span>} />
                                </div>
                            )}

                            <button onClick={handleReset} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-sm transition-colors">
                                <RefreshCw size={16} /> Coba Lagi
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function InfoRow({ label, value, mono = false }) {
    return (
        <div className="flex justify-between items-center gap-4">
            <span className="text-gray-400 text-sm shrink-0">{label}</span>
            <span className={`text-white text-sm font-medium text-right ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
        </div>
    );
}
