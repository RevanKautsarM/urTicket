<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Event;
use App\Models\EventTeamMember;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Permission;
use App\Models\Ticket;
use App\Models\User;
use App\Services\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UrTicketSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function seedPermissions(): void
    {
        foreach (['manage_users', 'verify_organizers', 'manage_events', 'manage_categories', 'view_transactions', 'view_analytics'] as $name) {
            Permission::create(['name' => $name, 'description' => $name]);
        }
    }

    public function test_checkin_requires_totp_token_and_prevents_double_checkin(): void
    {
        $organizer = User::create(['name' => 'Org', 'email' => 'org@test.com', 'password' => Hash::make('password'), 'role' => 'organizer']);
        $customer  = User::create(['name' => 'Cust', 'email' => 'cust@test.com', 'password' => Hash::make('password'), 'role' => 'user']);
        $cat       = Category::create(['name' => 'Music', 'slug' => 'music']);
        $event     = Event::create([
            'category_id' => $cat->id, 'title' => 'Concert', 'slug' => 'concert',
            'description' => 'Desc', 'date' => now()->addDays(5), 'location' => 'Jakarta',
            'price' => 100000, 'quota' => 10, 'status' => 'published', 'admin_id' => $organizer->id,
        ]);
        $order = Order::create([
            'user_id' => $customer->id, 'event_id' => $event->id,
            'order_number' => 'ORD-TEST1', 'status' => 'paid', 'total_price' => 100000, 'quantity' => 1,
        ]);
        $ticket = Ticket::create([
            'order_id' => $order->id, 'ticket_number' => 'TICK-TEST1',
            'secret_key' => 'secret1234567890', 'status' => 'active',
        ]);

        // 1. Without token -> rejected (422)
        $this->actingAs($organizer)->postJson('/api/organizer/checkin', [
            'ticket_number' => 'TICK-TEST1',
        ])->assertStatus(422);

        // 2. Expired token -> rejected (403)
        $oldWindow = TotpService::getCurrentWindow(30) - 5;
        $this->actingAs($organizer)->postJson('/api/organizer/checkin', [
            'ticket_number' => 'TICK-TEST1',
            't'             => $oldWindow,
            'token'         => TotpService::generateToken($ticket->secret_key, $oldWindow),
        ])->assertStatus(403);

        // 3. Valid token -> success (200)
        $nowWindow = TotpService::getCurrentWindow(30);
        $validToken = TotpService::generateToken($ticket->secret_key, $nowWindow);
        $this->actingAs($organizer)->postJson('/api/organizer/checkin', [
            'ticket_number' => 'TICK-TEST1',
            'event_id'      => $event->id,
            't'             => $nowWindow,
            'token'         => $validToken,
        ])->assertStatus(200);

        // 4. Double check-in -> rejected (400)
        $this->actingAs($organizer)->postJson('/api/organizer/checkin', [
            'ticket_number' => 'TICK-TEST1',
            'event_id'      => $event->id,
            't'             => $nowWindow,
            'token'         => $validToken,
        ])->assertStatus(400);
    }

    public function test_admin_permissions_and_super_admin_exclusivity(): void
    {
        $this->seedPermissions();
        $superAdmin = User::create(['name' => 'SA', 'email' => 'sa@test.com', 'password' => Hash::make('password'), 'role' => 'super_admin']);
        $admin      = User::create(['name' => 'Admin', 'email' => 'adm@test.com', 'password' => Hash::make('password'), 'role' => 'admin']);

        // Admin without manage_users permission -> 403
        $this->actingAs($admin)->getJson('/api/admin/users')->assertStatus(403);

        // Admin cannot create another admin -> 403
        $this->actingAs($admin)->postJson('/api/super-admin/admins', [
            'name' => 'New', 'email' => 'new@test.com', 'password' => 'password123',
        ])->assertStatus(403);

        // Super Admin can create Admin -> 201
        $this->actingAs($superAdmin)->postJson('/api/super-admin/admins', [
            'name' => 'Staff', 'email' => 'staff@test.com', 'password' => 'password123', 'permissions' => ['manage_users'],
        ])->assertStatus(201);
    }

    public function test_organizer_cannot_edit_other_organizer_event(): void
    {
        $org1 = User::create(['name' => 'Org1', 'email' => 'o1@test.com', 'password' => Hash::make('password'), 'role' => 'organizer']);
        $org2 = User::create(['name' => 'Org2', 'email' => 'o2@test.com', 'password' => Hash::make('password'), 'role' => 'organizer']);
        $cat  = Category::create(['name' => 'Music', 'slug' => 'music']);
        $event = Event::create([
            'category_id' => $cat->id, 'title' => 'Org1 Event', 'slug' => 'org1-event',
            'description' => 'Desc', 'date' => now()->addDays(5), 'location' => 'Jakarta',
            'price' => 50000, 'quota' => 10, 'status' => 'published', 'admin_id' => $org1->id,
        ]);

        $this->actingAs($org2)->deleteJson("/api/organizer/events/{$event->id}")->assertStatus(403);
    }

    public function test_payment_confirm_twice_issues_tickets_only_once(): void
    {
        $org  = User::create(['name' => 'Org', 'email' => 'o@test.com', 'password' => Hash::make('password'), 'role' => 'organizer']);
        $cust = User::create(['name' => 'Cust', 'email' => 'c@test.com', 'password' => Hash::make('password'), 'role' => 'user']);
        $cat  = Category::create(['name' => 'Music', 'slug' => 'music']);
        $event = Event::create([
            'category_id' => $cat->id, 'title' => 'Show', 'slug' => 'show',
            'description' => 'Desc', 'date' => now()->addDays(5), 'location' => 'Jakarta',
            'price' => 50000, 'quota' => 10, 'status' => 'published', 'admin_id' => $org->id,
        ]);
        $order = Order::create([
            'user_id' => $cust->id, 'event_id' => $event->id,
            'order_number' => 'ORD-PAY1', 'status' => 'pending', 'total_price' => 100000, 'quantity' => 2,
        ]);
        $payment = Payment::create([
            'order_id' => $order->id, 'payment_method' => 'qris', 'payment_code' => 'QR-123', 'amount' => 100000, 'status' => 'pending',
        ]);

        $this->actingAs($cust)->postJson('/api/payments/confirm', ['payment_id' => $payment->id])->assertStatus(200);
        $this->actingAs($cust)->postJson('/api/payments/confirm', ['payment_id' => $payment->id])->assertStatus(400);

        $this->assertEquals(2, Ticket::where('order_id', $order->id)->count());
    }
}
