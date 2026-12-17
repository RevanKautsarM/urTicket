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

        $user = auth()->user();

        try {
            DB::beginTransaction();

            OrderController::expireStalePendingOrders();

            $payment = Payment::with('order')
                ->where('id', $request->payment_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($payment->order->user_id !== $user->id) {
                DB::rollBack();
                return response()->json(['message' => 'Akses ditolak.'], 403);
            }

            if ($payment->status !== 'pending' || $payment->order->status !== 'pending') {
                DB::rollBack();
                return response()->json(['message' => 'Pembayaran sudah diproses atau kedaluwarsa.'], 400);
            }

            $order = Order::where('id', $payment->order_id)->lockForUpdate()->firstOrFail();

            if (Ticket::where('order_id', $order->id)->exists()) {
                DB::rollBack();
                return response()->json(['message' => 'Tiket untuk pesanan ini sudah diterbitkan.'], 400);
            }

            // 1. Update payment status
            $payment->update([
                'status'       => 'success',
                'payment_date' => now(),
            ]);

            // 2. Update order status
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
            \Illuminate\Support\Facades\Log::error('Payment confirm error: ' . $e->getMessage());
            return response()->json([
                'message' => 'Gagal memproses pembayaran.',
            ], 500);
        }
    }

    /**
     * Buat atau ambil Midtrans Snap Token untuk Order (QRIS Sandbox).
     */
    public function createSnapToken(Request $request)
    {
        $request->validate([
            'order_number' => 'required|string|exists:orders,order_number',
        ]);

        $user = auth()->user();
        $order = Order::with('event')->where('order_number', $request->order_number)->firstOrFail();

        if ($order->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if ($order->status !== 'pending') {
            return response()->json(['message' => 'Pesanan ini tidak lagi menunggu pembayaran.'], 400);
        }

        $serverKey = config('midtrans.server_key');
        if (empty($serverKey)) {
            return response()->json(['message' => 'Konfigurasi Midtrans Server Key belum diatur.'], 500);
        }

        $existingPayment = Payment::where('order_id', $order->id)->where('status', 'pending')->first();
        if ($existingPayment && !empty($existingPayment->snap_token)) {
            return response()->json([
                'snap_token' => $existingPayment->snap_token,
                'client_key' => config('midtrans.client_key'),
                'payment'    => $existingPayment,
                'order'      => $order,
            ]);
        }

        $snapUrl = config('midtrans.is_production')
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        $response = \Illuminate\Support\Facades\Http::withBasicAuth($serverKey, '')
            ->post($snapUrl, [
                'transaction_details' => [
                    'order_id'     => $order->order_number,
                    'gross_amount' => (int) $order->total_price,
                ],
                'enabled_payments' => ['qris', 'gopay'],
                'customer_details' => [
                    'first_name' => $user->name,
                    'email'      => $user->email,
                ],
            ]);

        if (!$response->successful()) {
            \Illuminate\Support\Facades\Log::error('Midtrans Snap error: ' . $response->body());
            return response()->json(['message' => 'Gagal membuat transaksi Midtrans.'], 502);
        }

        $snapToken = $response->json('token');

        $payment = Payment::updateOrCreate(
            ['order_id' => $order->id],
            [
                'payment_method'     => 'qris',
                'payment_code'       => $order->order_number,
                'snap_token'         => $snapToken,
                'amount'             => $order->total_price,
                'status'             => 'pending',
                'transaction_status' => 'pending',
            ]
        );

        return response()->json([
            'snap_token' => $snapToken,
            'client_key' => config('midtrans.client_key'),
            'payment'    => $payment,
            'order'      => $order,
        ]);
    }

    /**
     * Webhook / Payment Notification dari Midtrans (tanpa Sanctum).
     */
    public function midtransWebhook(Request $request)
    {
        $serverKey   = config('midtrans.server_key');
        $orderId     = (string) $request->input('order_id');
        $statusCode  = (string) $request->input('status_code');
        $grossAmount = (string) $request->input('gross_amount');
        $signature   = (string) $request->input('signature_key');

        $expectedSignature = hash('sha512', $orderId . $statusCode . $grossAmount . $serverKey);
        if (!hash_equals($expectedSignature, $signature)) {
            return response()->json(['message' => 'Invalid signature'], 403);
        }

        $this->syncMidtransTransaction(
            $orderId,
            (string) $request->input('transaction_status'),
            (string) $request->input('transaction_id'),
            (string) $request->input('payment_type'),
            (string) $request->input('fraud_status', 'accept')
        );

        return response()->json(['message' => 'OK']);
    }

    /**
     * Cek status pembayaran Order milik Customer (sinkronisasi ke API Midtrans jika masih pending).
     */
    public function checkMidtransStatus(string $orderNumber)
    {
        $order = Order::with('event')->where('order_number', $orderNumber)->firstOrFail();
        if ($order->user_id !== auth()->id()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $payment = Payment::where('order_id', $order->id)->first();

        if ($order->status === 'pending') {
            $serverKey = config('midtrans.server_key');
            if (!empty($serverKey)) {
                $statusUrl = config('midtrans.is_production')
                    ? "https://api.midtrans.com/v2/{$orderNumber}/status"
                    : "https://api.sandbox.midtrans.com/v2/{$orderNumber}/status";

                $res = \Illuminate\Support\Facades\Http::withBasicAuth($serverKey, '')->get($statusUrl);
                if ($res->successful() && $res->json('transaction_status')) {
                    $this->syncMidtransTransaction(
                        $orderNumber,
                        (string) $res->json('transaction_status'),
                        (string) $res->json('transaction_id'),
                        (string) $res->json('payment_type'),
                        (string) $res->json('fraud_status', 'accept')
                    );
                    $order->refresh();
                    $payment = Payment::where('order_id', $order->id)->first();
                }
            }
        }

        return response()->json([
            'order'   => $order,
            'payment' => $payment,
        ]);
    }

    private function syncMidtransTransaction(string $orderNumber, string $txStatus, string $txId, string $paymentType, string $fraudStatus = 'accept'): void
    {
        DB::transaction(function () use ($orderNumber, $txStatus, $txId, $paymentType, $fraudStatus) {
            $order = Order::where('order_number', $orderNumber)->lockForUpdate()->first();
            if (!$order) return;

            $payment = Payment::where('order_id', $order->id)->lockForUpdate()->first();

            $isPaid = ($txStatus === 'settlement') || ($txStatus === 'capture' && $fraudStatus === 'accept');

            if ($isPaid) {
                if ($payment) {
                    $payment->update([
                        'status'             => 'success',
                        'transaction_id'     => $txId ?: $payment->transaction_id,
                        'payment_type'       => $paymentType ?: $payment->payment_type,
                        'transaction_status' => $txStatus,
                        'payment_date'       => $payment->payment_date ?? now(),
                    ]);
                }
                if ($order->status !== 'paid') {
                    $order->update(['status' => 'paid']);
                }
                if (!Ticket::where('order_id', $order->id)->exists()) {
                    $bookedSeats = \App\Models\EventSeat::where('order_id', $order->id)->get();
                    $qty = $order->quantity ?? 1;
                    if ($bookedSeats->count() > 0) {
                        \App\Models\EventSeat::where('order_id', $order->id)->update(['reserved_until' => null]);
                    }
                    for ($i = 0; $i < $qty; $i++) {
                        Ticket::create([
                            'order_id'      => $order->id,
                            'ticket_number' => 'TICK-' . strtoupper(Str::random(12)),
                            'secret_key'    => bin2hex(random_bytes(16)),
                            'seat_code'     => isset($bookedSeats[$i]) ? $bookedSeats[$i]->seat_code : null,
                            'status'        => 'active',
                        ]);
                    }
                }
            } elseif (in_array($txStatus, ['expire', 'cancel', 'deny'])) {
                $mapped = $txStatus === 'expire' ? 'expired' : ($txStatus === 'cancel' ? 'cancelled' : 'failed');
                if ($payment) {
                    $payment->update([
                        'status'             => $mapped,
                        'transaction_id'     => $txId ?: $payment->transaction_id,
                        'payment_type'       => $paymentType ?: $payment->payment_type,
                        'transaction_status' => $txStatus,
                    ]);
                }
                if ($order->status === 'pending') {
                    $order->update(['status' => 'cancelled']);
                }
            }
        });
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
