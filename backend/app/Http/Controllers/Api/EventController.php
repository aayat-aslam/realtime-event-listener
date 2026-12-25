<?php

namespace App\Http\Controllers\Api;

use App\Events\EventPublished;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreEventRequest;
use App\Http\Resources\EventLogResource;
use App\Models\EventLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class EventController extends Controller
{
    /**
     * Latest events, newest first, with optional type filter and search.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['nullable', Rule::in(EventLog::TYPES)],
            'search' => ['nullable', 'string', 'max:120'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $events = EventLog::query()
            ->with('user:id,name')
            ->when($validated['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->when($validated['search'] ?? null, fn ($query, $search) => $query->where('name', 'like', "%{$search}%"))
            ->latest('id')
            ->limit($validated['limit'] ?? 50)
            ->get();

        return response()->json([
            'success' => true,
            'data' => EventLogResource::collection($events),
        ]);
    }

    /**
     * Publish a new event and broadcast it.
     */
    public function store(StoreEventRequest $request): JsonResponse
    {
        $eventLog = $request->user()->eventLogs()->create([
            ...$request->validated(),
            'status' => EventLog::STATUS_PENDING,
        ]);

        EventPublished::dispatch($eventLog);

        return response()->json([
            'success' => true,
            'message' => 'Event published.',
            'data' => new EventLogResource($eventLog->load('user:id,name')),
        ], Response::HTTP_CREATED);
    }

    /**
     * Totals for the dashboard stat cards.
     */
    public function stats(): JsonResponse
    {
        $byStatus = EventLog::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $byType = EventLog::query()
            ->selectRaw('type, COUNT(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        return response()->json([
            'success' => true,
            'data' => [
                'total' => (int) $byStatus->sum(),
                'pending' => (int) ($byStatus[EventLog::STATUS_PENDING] ?? 0),
                'processed' => (int) ($byStatus[EventLog::STATUS_PROCESSED] ?? 0),
                'today' => EventLog::query()->where('created_at', '>=', today())->count(),
                'by_type' => collect(EventLog::TYPES)
                    ->mapWithKeys(fn ($type) => [$type => (int) ($byType[$type] ?? 0)]),
            ],
        ]);
    }
}
