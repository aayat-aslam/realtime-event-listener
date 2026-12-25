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
 * Fired by the queued listener once an event has been processed.
 */
class EventProcessed implements ShouldBroadcastNow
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
        return 'event.processed';
    }

    public function broadcastWith(): array
    {
        return (new EventLogResource($this->eventLog))->resolve();
    }
}
