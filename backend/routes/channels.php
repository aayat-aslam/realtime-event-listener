<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

// Shared live event feed: any active, authenticated user may listen.
Broadcast::channel('events', function ($user) {
    return (bool) $user->is_active;
});
