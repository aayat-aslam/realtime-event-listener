<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EventLog extends Model
{
    public const TYPES = ['info', 'success', 'warning', 'error'];

    public const STATUS_PENDING = 'pending';

    public const STATUS_PROCESSED = 'processed';

    protected $fillable = [
        'user_id',
        'name',
        'type',
        'payload',
        'status',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'processed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
