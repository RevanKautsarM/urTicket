<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Category;
use App\Models\Event;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Ticket;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // =============================================
        // 1. AKUN DUMMY USER (simulasi login Google)
        // =============================================
        $user1 = User::firstOrCreate(
            ['email' => 'rizkydemo@gmail.com'],
            [
                'name'      => 'Rizky Mulyana (Demo)',
                'google_id' => 'google_dummy_001',
                'avatar'    => 'https://ui-avatars.com/api/?name=Rizky+Mulyana&background=7c3aed&color=fff&size=128',
                'role'      => 'user',
                'password'  => null,
            ]
        );

        $user2 = User::firstOrCreate(
            ['email' => 'sitidemo@gmail.com'],
            [
                'name'      => 'Mion (Demo)',
                'google_id' => 'google_dummy_002',
                'avatar'    => 'https://ui-avatars.com/api/?name=M&background=0f5132&color=fff&size=128',
                'role'      => 'user',
                'password'  => null,
            ]
        );

        // =============================================
        // 2. KATEGORI
        // =============================================
        $categories = ['Konser', 'Seminar', 'Festival', 'Olahraga', 'Pameran'];
        $createdCategories = [];
        foreach ($categories as $cat) {
            $createdCategories[$cat] = Category::firstOrCreate(
                ['slug' => Str::slug($cat)],
                ['name' => $cat, 'slug' => Str::slug($cat)]
            );
        }

        // =============================================
        // 3. EVENT DEMO
        // =============================================
        $events = [
            [
                'title'       => 'Konser Malam Puisi 2026',
                'slug'        => 'konser-malam-puisi-2026',
                'description' => "Sebuah malam penuh syair dan harmoni.\n\nNikmati penampilan musisi dan penyair terbaik Indonesia dalam satu panggung megah. Acara ini menggabungkan pertunjukan musik akustik dengan pembacaan puisi kontemporer.",
                'date'        => now()->addDays(30)->setHour(19)->setMinute(0),
                'location'    => 'Gedung Kesenian Jakarta, Jakarta Pusat',
                'price'       => 150000,
                'quota'       => 500,
                'status'      => 'published',
                'category'    => 'Konser',
            ],
            [
                'title'       => 'Tech Summit Indonesia 2026',
                'slug'        => 'tech-summit-indonesia-2026',
                'description' => "Konferensi teknologi terbesar di Asia Tenggara.\n\nBertemu dengan ribuan developer, startup founder, dan investor teknologi. Hadir lebih dari 50 pembicara dari perusahaan teknologi global.",
                'date'        => now()->addDays(14)->setHour(8)->setMinute(30),
                'location'    => 'Jakarta Convention Center, Jakarta',
                'price'       => 350000,
                'quota'       => 3,   // Sengaja sedikit untuk demo "hampir habis"
                'status'      => 'published',
                'category'    => 'Seminar',
            ],
            [
                'title'       => 'Festival Kuliner Nusantara',
                'slug'        => 'festival-kuliner-nusantara',
                'description' => "Rayakan kekayaan cita rasa Indonesia!\n\nLebih dari 200 stand makanan dari 34 provinsi Indonesia hadir dalam satu lokasi. Ada pertunjukan memasak live dari chef ternama.",
                'date'        => now()->addDays(7)->setHour(10)->setMinute(0),
                'location'    => 'Lapangan Banteng, Jakarta Pusat',
                'price'       => 50000,
                'quota'       => 2000,
                'status'      => 'published',
                'category'    => 'Festival',
            ],
            [
                'title'       => 'Bandung Marathon 2026',
                'slug'        => 'bandung-marathon-2026',
                'description' => "Uji stamina Anda di kota kembang!\n\nRute 10K, 21K, dan 42K tersedia untuk semua tingkat kemampuan. Melewati jalur bersejarah dan pemandangan Kota Bandung yang indah.",
                'date'        => now()->addDays(60)->setHour(5)->setMinute(30),
                'location'    => 'Alun-Alun Kota Bandung',
                'price'       => 200000,
                'quota'       => 0,   // Sold Out demo
                'status'      => 'published',
                'category'    => 'Olahraga',
            ],
        ];

        $createdEvents = [];
        foreach ($events as $eventData) {
            $categoryKey = $eventData['category'];
            unset($eventData['category']);
            $eventData['category_id'] = $createdCategories[$categoryKey]->id;

            $createdEvents[] = Event::firstOrCreate(
                ['slug' => $eventData['slug']],
                $eventData
            );
        }

        // Tiers for Konser Malam Puisi 2026
        if ($createdEvents[0]->tiers()->count() === 0) {
            $createdEvents[0]->tiers()->createMany([
                ['name' => 'Regular', 'price' => 150000, 'quota' => 400],
                ['name' => 'VIP', 'price' => 350000, 'quota' => 100],
            ]);
        }

        // Tiers for Tech Summit Indonesia 2026
        if ($createdEvents[1]->tiers()->count() === 0) {
            $createdEvents[1]->tiers()->createMany([
                ['name' => 'Early Bird', 'price' => 250000, 'quota' => 1],
                ['name' => 'Regular', 'price' => 350000, 'quota' => 1],
                ['name' => 'Premium', 'price' => 500000, 'quota' => 1],
            ]);
        }

        // =============================================
        // 3.5. KURSI BIOSKOP / VENUE (Seat Map)
        // =============================================
        // Generate seats for Event 1 (Konser Malam Puisi 2026)
        if (\App\Models\EventSeat::where('event_id', $createdEvents[0]->id)->count() === 0) {
            $vipTier = $createdEvents[0]->tiers()->where('name', 'VIP')->first();
            $regularTier = $createdEvents[0]->tiers()->where('name', 'Regular')->first();

            $rows = [
                'A' => ['tier' => $vipTier],
                'B' => ['tier' => $vipTier],
                'C' => ['tier' => $regularTier],
                'D' => ['tier' => $regularTier],
                'E' => ['tier' => $regularTier],
            ];

            foreach ($rows as $rowCode => $config) {
                for ($num = 1; $num <= 8; $num++) {
                    \App\Models\EventSeat::create([
                        'event_id'       => $createdEvents[0]->id,
                        'ticket_tier_id' => $config['tier']?->id,
                        'row_code'       => $rowCode,
                        'seat_number'    => $num,
                        'seat_code'      => $rowCode . $num,
                        'status'         => 'available',
                    ]);
                }
            }
        }

        // =============================================
        // 4. ORDER + PAYMENT + TIKET DEMO (sudah lunas)
        // =============================================
        $eventForOrder = $createdEvents[0]; // "Konser Malam Puisi"

        // Cek jika user1 belum pernah order event ini
        $existingOrder = Order::where('user_id', $user1->id)
            ->where('event_id', $eventForOrder->id)
            ->first();

        if (!$existingOrder) {
            $order = Order::create([
                'user_id'      => $user1->id,
                'event_id'     => $eventForOrder->id,
                'order_number' => 'ORD-DEMO000001',
                'quantity'     => 2,
                'total_price'  => $eventForOrder->price * 2,
                'status'       => 'paid',
            ]);

            Payment::create([
                'order_id'       => $order->id,
                'payment_method' => 'bank_transfer',
                'amount'         => $order->total_price,
                'status'         => 'success',
            ]);

            // Tiket 1 — valid (belum di-scan)
            Ticket::create([
                'order_id'      => $order->id,
                'ticket_number' => 'TICK-DEMO0000001A',
                'status'        => 'active',
            ]);

            // Tiket 2 — sudah digunakan (sudah di-scan, demo status "used")
            Ticket::create([
                'order_id'      => $order->id,
                'ticket_number' => 'TICK-DEMO0000001B',
                'status'        => 'used',
            ]);

            // Kurangi kuota event
            $eventForOrder->decrement('quota', 2);
        }

        $this->command->info('✅ Demo seeder selesai!');
        $this->command->table(
            ['Tipe', 'Nama / Info', 'Detail'],
            [
                ['👑 Admin', 'Admin StayTicket', 'admin@stayticket.com / password'],
                ['👤 User Demo 1', 'Rizky Mulyana (Demo)', 'rizkydemo@gmail.com (Google dummy)'],
                ['👤 User Demo 2', 'Mion (Demo)', 'sitidemo@gmail.com (Google dummy)'],
                ['🎫 Event 1', 'Konser Malam Puisi 2026', 'Published | Rp 150.000 | 500 kuota'],
                ['🎫 Event 2', 'Tech Summit Indonesia 2026', 'Published | Rp 350.000 | 3 kuota (hampir habis)'],
                ['🎫 Event 3', 'Festival Kuliner Nusantara', 'Published | Rp 50.000 | 2000 kuota'],
                ['🎫 Event 4', 'Bandung Marathon 2026', 'Published | Rp 200.000 | SOLD OUT'],
                ['📦 Order Demo', 'ORD-DEMO000001', 'Rizky → Konser Malam Puisi | 2 Tiket | Paid'],
                ['🎟️ Tiket 1', 'TICK-DEMO0000001A', 'Status: ACTIVE (bisa di-scan)'],
                ['🎟️ Tiket 2', 'TICK-DEMO0000001B', 'Status: USED (sudah di-scan)'],
            ]
        );
    }
}
