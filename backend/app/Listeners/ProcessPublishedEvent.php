<?php

namespace App\Listeners;

use App\Events\EventProcessed;
use App\Events\EventPublished;
use App\Models\EventLog;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

/**
 * Runs on the queue worker, marks the event as processed and
 * broadcasts the status change to every connected dashboard.
 */
class ProcessPublishedEvent implements ShouldQueue
{
    use InteractsWithQueue;

    public function handle(EventPublished $event): void
    {
        $eventLog = $event->eventLog;

        if ($eventLog->status === EventLog::STATUS_PROCESSED) {
            return;
        }

        $eventLog->update([
            'status' => EventLog::STATUS_PROCESSED,
            'processed_at' => now(),
        ]);

        EventProcessed::dispatch($eventLog);
    }
}
