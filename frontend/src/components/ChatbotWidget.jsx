import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import publicService from '../services/publicService';
import { formatEventPrice } from '../utils/price';
import { assetUrl } from '../utils/url';
import { MessageSquare, X, Bot, Sparkles, ChevronRight, RefreshCw, Calendar, MapPin, Ticket, ShieldCheck, HelpCircle } from 'lucide-react';

const INITIAL_MESSAGE = {
    sender: 'bot',
    text: 'Halo! 👋 Selamat datang di urTicket Assistant. Ada yang bisa saya bantu hari ini?',
    options: [
        { id: 'popular_events', label: '🔥 Konser Terpopuler', icon: Sparkles },
        { id: 'categories', label: '🎫 Cari Berdasarkan Kategori', icon: Ticket },
        { id: 'payment_info', label: '💳 Cara & Metode Pembayaran', icon: ShieldCheck },
        { id: 'my_tickets', label: '🎟️ Bantuan Tiket Saya', icon: Calendar },
        { id: 'faq', label: '❓ Pertanyaan Umum (FAQ)', icon: HelpCircle },
    ]
};

export default function ChatbotWidget() {
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([INITIAL_MESSAGE]);
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen, isTyping]);

    const addBotResponse = (text, options = [], eventList = null) => {
        setIsTyping(true);
        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [
                ...prev,
                { sender: 'bot', text, options, eventList }
            ]);
        }, 500);
    };

    const handleOptionClick = async (optionId, optionLabel) => {
        setMessages(prev => [
            ...prev,
            { sender: 'user', text: optionLabel }
        ]);

        if (optionId === 'main_menu') {
            addBotResponse(
                'Tentu! Berikut menu utama yang bisa Anda pilih:',
                INITIAL_MESSAGE.options
            );
            return;
        }

        if (optionId === 'popular_events') {
            try {
                const res = await publicService.getEvents();
                const events = res.data.events.slice(0, 3);
                addBotResponse(
                    'Berikut adalah konser yang paling banyak dicari saat ini:',
                    [
                        { id: 'categories', label: '🎫 Cari Kategori Lain' },
                        { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                    ],
                    events
                );
            } catch {
                addBotResponse('Maaf, gagal mengambil data konser. Silakan coba lagi nanti.', [
                    { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                ]);
            }
            return;
        }

        if (optionId === 'categories') {
            addBotResponse('Pilih kategori konser yang ingin Anda jelajahi:', [
                { id: 'cat_pop', label: '🎵 Konser Pop' },
                { id: 'cat_rock', label: '🎸 Konser Rock' },
                { id: 'cat_kpop', label: '🎤 K-Pop' },
                { id: 'cat_klasik', label: '🎻 Klasik' },
                { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
            ]);
            return;
        }

        if (optionId.startsWith('cat_')) {
            const catMap = {
                cat_pop: 'Konser Pop',
                cat_rock: 'Konser Rock',
                cat_kpop: 'K-Pop',
                cat_klasik: 'Klasik'
            };
            const catName = catMap[optionId];
            try {
                const res = await publicService.getEvents({ search: catName });
                const filtered = res.data.events.filter(e => e.category?.name?.toLowerCase().includes(catName.toLowerCase()) || e.title.toLowerCase().includes(catName.toLowerCase()));
                const list = filtered.length > 0 ? filtered : res.data.events.slice(0, 2);

                addBotResponse(
                    `Berikut konser untuk kategori **${catName}**:`,
                    [
                        { id: 'categories', label: '🎫 Kategori Lain' },
                        { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                    ],
                    list
                );
            } catch {
                addBotResponse('Gagal mengambil data konser kategori tersebut.', [
                    { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                ]);
            }
            return;
        }

        if (optionId === 'payment_info') {
            addBotResponse(
                `urTicket mendukung berbagai metode pembayaran instan:\n\n` +
                `• **QRIS**: Scan via GoPay, OVO, DANA, ShopeePay, LinkAja, dll.\n` +
                `• **Virtual Account**: Bank BCA, BNI, BRI, & Mandiri (Kode unik otomatis).\n` +
                `• **E-Wallet Direct**: Pembayaran cepat dari dompet digital favorit Anda.\n\n` +
                `Semua transaksi diproses secara real-time dan tiket langsung diterbitkan setelah bayar!`,
                [
                    { id: 'popular_events', label: '🔥 Cari Konser Dulu' },
                    { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                ]
            );
            return;
        }

        if (optionId === 'my_tickets') {
            addBotResponse(
                `Untuk melihat e-ticket yang sudah Anda beli:\n\n` +
                `1. Klik menu **"Tiket Saya"** di navbar atas (atau tombol di bawah ini).\n` +
                `2. Tunjukkan **QR Code** e-ticket pada petugas di lokasi saat Check-in.\n` +
                `3. Anda juga dapat melakukan simulasi **Reset Demo** di halaman Tiket Saya jika ingin mencoba alur transaksi baru.`,
                [
                    { id: 'go_to_tickets', label: '🎟️ Buka Halaman Tiket Saya' },
                    { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                ]
            );
            return;
        }

        if (optionId === 'go_to_tickets') {
            setIsOpen(false);
            navigate('/dashboard');
            return;
        }

        if (optionId === 'faq') {
            addBotResponse(
                `Berikut adalah pertanyaan yang sering ditanyakan:\n\n` +
                `❓ **Berapa batas maksimal tiket?**\nSetiap akun dapat membeli maksimal 2 tiket untuk satu konser.\n\n` +
                `❓ **Apakah ada pilihan kelas/tier tiket?**\nYa! Beberapa konser memiliki pilihan tier seperti VIP, Premium, Early Bird, dan Regular dengan harga serta benefit berbeda.\n\n` +
                `❓ **Bagaimana jika tiket habis?**\nKonser akan ditandai **SOLD OUT** jika kuota seluruh tier sudah habis.`,
                [
                    { id: 'payment_info', label: '💳 Tanya Metode Bayar' },
                    { id: 'main_menu', label: '🔙 Kembali ke Menu Utama' }
                ]
            );
            return;
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50">
            {/* Toggle Button */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="relative group p-4 rounded-full text-white shadow-2xl hover:scale-105 transition-all duration-300 flex items-center justify-center cursor-pointer"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                >
                    <MessageSquare size={26} />
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-green-400 border-2 border-gray-900 rounded-full animate-pulse"></span>
                    
                    {/* Tooltip */}
                    <div className="absolute right-16 bg-gray-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl border border-gray-700 shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                        Butuh bantuan? Chat kami!
                    </div>
                </button>
            )}

            {/* Chat Box Popup */}
            {isOpen && (
                <div className="w-[360px] sm:w-[400px] h-[540px] bg-gray-900 border border-gray-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300">
                    {/* Header */}
                    <div className="p-4 flex items-center justify-between text-white shadow-md" style={{ backgroundColor: 'var(--color-primary)' }}>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
                                <Bot size={22} className="text-white" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm leading-tight flex items-center gap-1.5">
                                    urTicket Assistant
                                    <Sparkles size={14} className="text-yellow-300" />
                                </h3>
                                <p className="text-xs text-purple-200 flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                                    Online • Balasan Instan
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => setMessages([INITIAL_MESSAGE])}
                                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-purple-200 hover:text-white"
                                title="Reset Chat"
                            >
                                <RefreshCw size={16} />
                            </button>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-white/10 rounded-xl transition-colors text-purple-200 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Messages Body */}
                    <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-900/95 scrollbar-thin">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] p-3.5 rounded-2xl text-sm leading-relaxed ${
                                        msg.sender === 'user'
                                            ? 'bg-purple-600 text-white rounded-br-none shadow-md'
                                            : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-bl-none shadow-sm'
                                    }`}
                                >
                                    <div className="whitespace-pre-line">{msg.text}</div>
                                </div>

                                {/* Embedded Event Cards if available */}
                                {msg.eventList && msg.eventList.length > 0 && (
                                    <div className="mt-3 space-y-2.5 w-full">
                                        {msg.eventList.map(evt => (
                                            <div
                                                key={evt.id}
                                                onClick={() => {
                                                    setIsOpen(false);
                                                    navigate(`/events/${evt.slug}`);
                                                }}
                                                className="bg-gray-800/80 hover:bg-gray-800 border border-purple-500/30 hover:border-purple-500/70 p-3 rounded-2xl transition-all cursor-pointer flex gap-3 items-center group"
                                            >
                                                <div className="w-12 h-12 rounded-xl bg-gray-900 overflow-hidden shrink-0 border border-gray-700">
                                                    {evt.poster ? (
                                                        <img src={assetUrl(evt.poster)} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-500">No Image</div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-white font-bold text-xs truncate group-hover:text-purple-300 transition-colors">{evt.title}</p>
                                                    <p className="text-purple-400 font-semibold text-xs mt-0.5">
                                                        {formatEventPrice(evt)}
                                                    </p>
                                                    <p className="text-gray-400 text-[10px] truncate mt-0.5">{evt.location}</p>
                                                </div>
                                                <ChevronRight size={16} className="text-purple-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Option Buttons */}
                                {msg.options && msg.options.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2 w-full">
                                        {msg.options.map(opt => {
                                            const OptIcon = opt.icon;
                                            return (
                                                <button
                                                    key={opt.id}
                                                    onClick={() => handleOptionClick(opt.id, opt.label)}
                                                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 hover:bg-purple-600/20 border border-purple-500/30 hover:border-purple-500/60 text-purple-300 hover:text-purple-200 text-xs font-semibold transition-all cursor-pointer"
                                                >
                                                    {OptIcon && <OptIcon size={14} />}
                                                    <span>{opt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Typing indicator */}
                        {isTyping && (
                            <div className="flex items-center gap-2 text-gray-400 text-xs bg-gray-800/50 px-3 py-2 rounded-xl border border-gray-700/50 w-fit">
                                <Bot size={14} className="animate-spin text-purple-400" />
                                Bot sedang mengetik...
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Footer note */}
                    <div className="p-3 bg-gray-950 border-t border-gray-800 text-center">
                        <p className="text-[10px] text-gray-500">Pilih opsi di atas untuk berinteraksi secara cepat.</p>
                    </div>
                </div>
            )}
        </div>
    );
}
