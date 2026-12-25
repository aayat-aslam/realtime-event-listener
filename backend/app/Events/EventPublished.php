<?php

namespace App\Events;

use App\Http\Resources\EventLogResource;
use App\Models\EventLog;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Fired when a user publishes an event. Broadcast immediately so every
 * connected dashboard sees it while it is still pending.
 */
class EventPublished implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public EventLog $eventLog)
    {
        $this->eventLog->loadMissing('user');
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('events')];
    }

    public function broadcastAs(): string
    {
        return 'event.published';
    }

    public function broadcastWith(): array
    {
        return (new EventLogResource($this->eventLog))->resolve();
    }
}
