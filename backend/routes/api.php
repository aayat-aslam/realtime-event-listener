<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EventController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Authentication Routes
|--------------------------------------------------------------------------
*/

Route::prefix('auth')->group(function () {

    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:5,1');

    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1');

    // Outside auth:api on purpose: it must accept an expired token
    // (within JWT_REFRESH_TTL), which auth:api would reject.
    Route::post('/refresh', [AuthController::class, 'refresh'])
        ->middleware('throttle:30,1');

});

/*
|--------------------------------------------------------------------------
| Protected Authentication Routes
|--------------------------------------------------------------------------
*/

Route::prefix('auth')
    ->middleware(['auth:api', 'active'])
    ->group(function () {

        Route::post('/logout', [AuthController::class, 'logout']);

        Route::get('/me', [AuthController::class, 'me']);

    });

/*
|--------------------------------------------------------------------------
| Live Events
|--------------------------------------------------------------------------
*/

Route::prefix('events')
    ->middleware(['auth:api', 'active'])
    ->group(function () {

        Route::get('/', [EventController::class, 'index']);

        Route::get('/stats', [EventController::class, 'stats']);

        Route::post('/', [EventController::class, 'store'])
            ->middleware('throttle:60,1');

    });
