<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * Daftar metode pembayaran yang tersedia.
     */
    public function methods()
    {
        $methods = [
            [
                'group'   => 'QRIS',
                'icon'    => 'qris',
                'methods' => [
                    ['id' => 'qris', 'name' => 'QRIS (Semua Aplikasi)', 'description' => 'Bayar via GoPay, OVO, DANA, ShopeePay, dll.'],
                ],
            ],
            [
                'group'   => 'Virtual Account (Bank Transfer)',
                'icon'    => 'bank',
                'methods' => [
                    ['id' => 'va_bca',     'name' => 'Bank BCA',     'description' => 'Virtual Account BCA'],
                    ['id' => 'va_bni',     'name' => 'Bank BNI',     'description' => 'Virtual Account BNI'],
                    ['id' => 'va_bri',     'name' => 'Bank BRI',     'description' => 'Virtual Account BRI'],
                    ['id' => 'va_mandiri', 'name' => 'Bank Mandiri', 'description' => 'Virtual Account Mandiri'],
                ],
            ],
            [
                'group'   => 'E-Wallet',
                'icon'    => 'ewallet',
                'methods' => [
                    ['id' => 'gopay',      'name' => 'GoPay',      'description' => 'Bayar via aplikasi Gojek'],
                    ['id' => 'ovo',        'name' => 'OVO',        'description' => 'Bayar via aplikasi OVO'],
                    ['id' => 'dana',       'name' => 'DANA',       'description' => 'Bayar via aplikasi DANA'],
                    ['id' => 'shopeepay',  'name' => 'ShopeePay',  'description' => 'Bayar via aplikasi Shopee'],
                ],
            ],
        ];

        return response()->json(['payment_methods' => $methods]);
    }

    /**
     * Membuat invoice pembayaran (belum dibayar).
     */
    public function store(Request $request)
    {
        $request->validate([
            'order_number'   => 'required|exists:orders,order_number',
            'payment_method' => 'required|string',
        ]);

        $user  = auth()->user();
        $order = Order::where('order_number', $request->order_number)
            ->where('user_id', $user->id)
            ->firstOrFail();

        if ($order->status !== 'pending') {
            return response()->json([
                'message' => 'Pesanan ini sudah dibayar atau dibatalkan.'
            ], 400);
        }

        // Cek apakah sudah ada payment pending untuk order ini
        $existingPayment = Payment::where('order_id', $order->id)
            ->where('status', 'pending')
            ->first();

        if ($existingPayment) {
            return response()->json([
                'message'      => 'Invoice pembayaran sudah dibuat sebelumnya.',
                'payment'      => $existingPayment,
                'order'        => $order->load('event'),
                'instructions' => $this->getPaymentInstructions($existingPayment->payment_method, $existingPayment->payment_code),
            ]);
        }

        // Generate kode pembayaran
        $paymentCode = $this->generatePaymentCode($request->payment_method);

        $payment = Payment::create([
            'order_id'       => $order->id,
            'payment_method' => $request->payment_method,
            'payment_code'   => $paymentCode,
            'amount'         => $order->total_price,
            'status'         => 'pending',
        ]);

        return response()->json([
            'message'      => 'Invoice pembayaran berhasil dibuat.',
            'payment'      => $payment,
            'order'        => $order->load('event'),
            'instructions' => $this->getPaymentInstructions($request->payment_method, $paymentCode),
        ], 201);
    }

    /**
     * Konfirmasi pembayaran (Simulasi: langsung sukses).
     */
    public function confirm(Request $request)
    {
        $request->validate([
            'payment_id' => 'required|exists:payments,id',
        ]);

        $user    = auth()->user();
        $payment = Payment::with('order')->findOrFail($request->payment_id);

        // Pastikan payment milik user ini
        if ($payment->order->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if ($payment->status !== 'pending') {
            return response()->json(['message' => 'Pembayaran sudah diproses.'], 400);
        }

        try {
            DB::beginTransaction();

            // 1. Update payment status
            $payment->update([
                'status'       => 'success',
                'payment_date' => now(),
            ]);

            // 2. Update order status
            $order = $payment->order;
            $order->update(['status' => 'paid']);

            // 3. Generate tiket (assign seat_code if seats booked)
            $tickets = [];
            $bookedSeats = \App\Models\EventSeat::where('order_id', $order->id)->get();
            $qty = $order->quantity ?? $order->total_tickets ?? 1;

            if ($bookedSeats->count() > 0) {
                \App\Models\EventSeat::where('order_id', $order->id)->update([
                    'reserved_until' => null, // Permanently sold
                ]);
            }

            for ($i = 0; $i < $qty; $i++) {
                $ticketNumber = 'TICK-' . strtoupper(Str::random(12));
                $seatCode = isset($bookedSeats[$i]) ? $bookedSeats[$i]->seat_code : null;

                $tickets[] = Ticket::create([
                    'order_id'      => $order->id,
                    'ticket_number' => $ticketNumber,
                    'secret_key'    => bin2hex(random_bytes(16)),
                    'seat_code'     => $seatCode,
                    'status'        => 'active',
                ]);
            }

            DB::commit();

            return response()->json([
                'message' => 'Pembayaran berhasil dikonfirmasi. Tiket Anda telah diterbitkan!',
                'payment' => $payment->fresh(),
                'tickets' => $tickets,
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'message' => 'Gagal memproses pembayaran.',
                'error'   => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Cek status pembayaran.
     */
    public function status($paymentId)
    {
        $user    = auth()->user();
        $payment = Payment::with('order.event')->findOrFail($paymentId);

        if ($payment->order->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        return response()->json([
            'payment'      => $payment,
            'order'        => $payment->order,
            'instructions' => $payment->status === 'pending'
                ? $this->getPaymentInstructions($payment->payment_method, $payment->payment_code)
                : null,
        ]);
    }

    /**
     * Generate kode pembayaran simulasi.
     */
    private function generatePaymentCode(string $method): string
    {
        if (str_starts_with($method, 'va_')) {
            // Virtual Account: 16 digit
            return rand(1000, 9999) . ' ' . rand(1000, 9999) . ' ' . rand(1000, 9999) . ' ' . rand(1000, 9999);
        }

        if ($method === 'qris') {
            // QRIS tidak butuh kode, tapi kita generate ID unik untuk referensi
            return 'QRIS-' . strtoupper(Str::random(8));
        }

        // E-Wallet: nomor referensi
        return 'EW-' . strtoupper(Str::random(10));
    }

    /**
     * Instruksi pembayaran per metode.
     */
    private function getPaymentInstructions(string $method, string $code): array
    {
        $bankNames = [
            'va_bca'     => 'BCA',
            'va_bni'     => 'BNI',
            'va_bri'     => 'BRI',
            'va_mandiri' => 'Mandiri',
        ];

        if (str_starts_with($method, 'va_')) {
            $bankName = $bankNames[$method] ?? 'Bank';
            return [
                'title' => "Transfer ke Virtual Account {$bankName}",
                'steps' => [
                    "Buka aplikasi {$bankName} Mobile / Internet Banking",
                    "Pilih menu Transfer > Virtual Account",
                    "Masukkan nomor Virtual Account: {$code}",
                    "Periksa detail pembayaran, pastikan nama dan jumlah sesuai",
                    "Konfirmasi dan selesaikan pembayaran",
                    "Simpan bukti pembayaran Anda",
                ],
                'code'      => $code,
                'code_label' => "Nomor Virtual Account {$bankName}",
            ];
        }

        if ($method === 'qris') {
            return [
                'title' => 'Scan QRIS untuk Pembayaran',
                'steps' => [
                    "Buka aplikasi e-wallet favorit Anda (GoPay, OVO, DANA, ShopeePay, dll.)",
                    "Pilih menu Scan / Bayar",
                    "Arahkan kamera ke QR Code yang ditampilkan",
                    "Periksa detail pembayaran dan konfirmasi",
                    "Pembayaran akan otomatis terkonfirmasi",
                ],
                'code'       => $code,
                'code_label' => 'Referensi QRIS',
            ];
        }

        // E-Wallet
        $walletNames = [
            'gopay'     => 'GoPay',
            'ovo'       => 'OVO',
            'dana'      => 'DANA',
            'shopeepay' => 'ShopeePay',
        ];
        $walletName = $walletNames[$method] ?? 'E-Wallet';

        return [
            'title' => "Bayar via {$walletName}",
            'steps' => [
                "Buka aplikasi {$walletName} di smartphone Anda",
                "Anda akan menerima notifikasi pembayaran otomatis",
                "Atau masukkan kode referensi: {$code}",
                "Periksa detail pembayaran dan konfirmasi",
                "Pembayaran akan otomatis terkonfirmasi",
            ],
            'code'       => $code,
            'code_label' => "Kode Referensi {$walletName}",
        ];
    }
}
