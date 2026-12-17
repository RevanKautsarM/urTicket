<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Event;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Kategori
        $categories = [
            'Konser Pop', 'Konser Rock', 'K-Pop', 'Klasik', 'Festival Musik', 'Jazz', 'Hip-Hop', 'EDM'
        ];
        $catMap = [];
        foreach ($categories as $cat) {
            $catMap[$cat] = Category::firstOrCreate(
                ['slug' => Str::slug($cat)],
                ['name' => $cat]
            )->id;
        }

        // 2. Dummy Events for Demo
        $events = [
            [
                'title' => 'Jakarta World Music Festival 2026',
                'description' => 'Festival musik terbesar tahun ini yang menampilkan musisi mancanegara dan lokal terbaik. Jangan lewatkan pengalaman luar biasa ini.',
                'date' => now()->addDays(14)->format('Y-m-d H:i:s'),
                'location' => 'Gelora Bung Karno, Jakarta',
                'category_id' => $catMap['Festival Musik'],
                'price' => 750000,
                'quota' => 5000,
                'poster' => 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&q=80',
            ],
            [
                'title' => 'Symphony of The Night',
                'description' => 'Malam pertunjukan orkestra klasik yang menenangkan jiwa.',
                'date' => now()->addDays(20)->format('Y-m-d H:i:s'),
                'location' => 'Ciputra Artpreneur, Jakarta',
                'category_id' => $catMap['Klasik'],
                'price' => 1200000,
                'quota' => 500,
                'poster' => 'https://images.unsplash.com/photo-1519575706483-221027bfbb31?w=800&q=80',
            ],
            [
                'title' => 'K-Pop Super Live',
                'description' => 'Grup idola K-Pop papan atas datang ke Indonesia! Bersiaplah untuk menari bersama.',
                'date' => now()->addDays(30)->format('Y-m-d H:i:s'),
                'location' => 'Indonesia Arena',
                'category_id' => $catMap['K-Pop'],
                'price' => 2500000,
                'quota' => 10000,
                'poster' => 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=800&q=80',
                'has_seat_selection' => true,
            ],
            [
                'title' => 'Rock The City Tour',
                'description' => 'Hentakan musik rock yang akan memecah kesunyian kota. Bawa energi terbaikmu!',
                'date' => now()->addDays(5)->format('Y-m-d H:i:s'),
                'location' => 'Stadion Madya, Jakarta',
                'category_id' => $catMap['Konser Rock'],
                'price' => 450000,
                'quota' => 3000,
                'poster' => 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=800&q=80',
            ],
            [
                'title' => 'Sunset Jazz & Chill',
                'description' => 'Nikmati akhir pekan dengan alunan musik jazz di pinggir pantai saat matahari terbenam.',
                'date' => now()->addDays(45)->format('Y-m-d H:i:s'),
                'location' => 'Ancol Beach City',
                'category_id' => $catMap['Jazz'],
                'price' => 300000,
                'quota' => 1500,
                'poster' => 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=800&q=80',
            ]
        ];

        foreach ($events as $ev) {
            $base = [
                'slug' => Str::slug($ev['title']),
                'has_seat_selection' => false,
            ];
            // Merge: $ev takes priority over $base (so per-event has_seat_selection wins)
            Event::create(array_merge($base, $ev));
        }
    }
}
