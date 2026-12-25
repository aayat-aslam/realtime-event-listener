<?php

namespace Tests\Feature;

use App\Events\EventProcessed;
use App\Events\EventPublished;
use App\Listeners\ProcessPublishedEvent;
use App\Models\EventLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class EventTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsApiUser(?User $user = null): User
    {
        $user ??= User::factory()->create();

        $this->withToken(auth('api')->login($user));

        return $user;
    }

    private function makeEvent(User $user, array $attributes = []): EventLog
    {
        return $user->eventLogs()->create([
            'name' => 'Something happened',
            'type' => 'info',
            'status' => EventLog::STATUS_PENDING,
            ...$attributes,
        ]);
    }

    public function test_guest_cannot_list_events(): void
    {
        $this->getJson('/api/events')->assertUnauthorized();
    }

    public function test_user_can_publish_event(): void
    {
        Event::fake([EventPublished::class]);

        $user = $this->actingAsApiUser();

        $response = $this->postJson('/api/events', [
            'name' => 'Payment received',
            'type' => 'success',
            'payload' => ['amount' => 49.99],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Payment received')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.payload.amount', 49.99);

        $this->assertDatabaseHas('event_logs', [
            'user_id' => $user->id,
            'name' => 'Payment received',
            'status' => 'pending',
        ]);

        Event::assertDispatched(
            EventPublished::class,
            fn (EventPublished $event) => $event->eventLog->name === 'Payment received'
        );
    }

    public function test_publish_validates_input(): void
    {
        $this->actingAsApiUser();

        $this->postJson('/api/events', ['name' => '', 'type' => 'nope'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'type']);
    }

    public function test_listener_marks_event_processed_and_broadcasts(): void
    {
        Event::fake([EventProcessed::class]);

        $eventLog = $this->makeEvent(User::factory()->create());

        (new ProcessPublishedEvent)->handle(new EventPublished($eventLog));

        $this->assertSame('processed', $eventLog->fresh()->status);
        $this->assertNotNull($eventLog->fresh()->processed_at);

        Event::assertDispatched(EventProcessed::class);
    }

    public function test_listener_is_registered_for_published_event(): void
    {
        Event::fake();

        Event::assertListening(EventPublished::class, ProcessPublishedEvent::class);
    }

    public function test_list_returns_newest_first_and_filters_by_type(): void
    {
        $user = $this->actingAsApiUser();

        $this->makeEvent($user, ['name' => 'First', 'type' => 'info']);
        $this->makeEvent($user, ['name' => 'Second', 'type' => 'error']);

        $this->getJson('/api/events')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Second')
            ->assertJsonPath('data.1.name', 'First');

        $this->getJson('/api/events?type=error')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Second');
    }

    public function test_stats_returns_totals(): void
    {
        $user = $this->actingAsApiUser();

        $this->makeEvent($user, ['type' => 'info']);
        $this->makeEvent($user, ['type' => 'error', 'status' => 'processed']);

        $this->getJson('/api/events/stats')
            ->assertOk()
            ->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.pending', 1)
            ->assertJsonPath('data.processed', 1)
            ->assertJsonPath('data.today', 2)
            ->assertJsonPath('data.by_type.error', 1);
    }
}
