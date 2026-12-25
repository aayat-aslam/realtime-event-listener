<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\Response;
use Tymon\JWTAuth\Exceptions\JWTException;

class AuthController extends Controller
{
    /**
     * Register a new user.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'password' => Hash::make($validated['password']),
            'is_active' => true,
        ]);

        $token = auth('api')->login($user);

        return $this->respondWithToken(
            $token,
            $user,
            'Registration successful.',
            Response::HTTP_CREATED
        );
    }

    /**
     * Authenticate an existing user.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = [
            'email' => strtolower($request->validated('email')),
            'password' => $request->validated('password'),
        ];

        if (! $token = auth('api')->attempt($credentials)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid email or password.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        $user = auth('api')->user();

        if (! $user->is_active) {
            auth('api')->logout();

            return response()->json([
                'success' => false,
                'message' => 'Your account has been deactivated.',
            ], Response::HTTP_FORBIDDEN);
        }

        return $this->respondWithToken(
            $token,
            $user,
            'Login successful.'
        );
    }

    /**
     * Logout and invalidate the current token.
     */
    public function logout(): JsonResponse
    {
        auth('api')->logout();

        return response()->json([
            'success' => true,
            'message' => 'Successfully logged out.',
        ]);
    }

    /**
     * Refresh the current JWT.
     *
     * Accepts an expired token as long as it is within JWT_REFRESH_TTL,
     * so this route is not behind auth:api.
     */
    public function refresh(): JsonResponse
    {
        try {
            $token = auth('api')->refresh();
        } catch (JWTException) {
            return response()->json([
                'success' => false,
                'message' => 'Token cannot be refreshed. Please log in again.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        $user = auth('api')->setToken($token)->user();

        if (! $user || ! $user->is_active) {
            auth('api')->invalidate();

            return response()->json([
                'success' => false,
                'message' => 'Your account is inactive.',
            ], Response::HTTP_FORBIDDEN);
        }

        return $this->respondWithToken(
            $token,
            $user,
            'Token refreshed successfully.'
        );
    }

    /**
     * Return the authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => [
                'user' => new UserResource($request->user('api')),
            ],
        ]);
    }

    /**
     * Format authentication response.
     */
    private function respondWithToken(
        string $token,
        User $user,
        string $message,
        int $status = Response::HTTP_OK
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60,
            'data' => [
                'user' => new UserResource($user),
            ],
        ], $status);
    }
}
