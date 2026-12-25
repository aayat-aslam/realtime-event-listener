<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Registration should create a user and return JWT.
     */
    public function test_user_can_register(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', 'test@example.com')
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'expires_in',
                'data' => [
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'is_active',
                    ],
                ],
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'test@example.com',
            'is_active' => true,
        ]);
    }

    /**
     * Registration validation should reject invalid data.
     */
    public function test_registration_validation(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'invalid-email',
            'password' => '123',
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name',
                'email',
                'password',
            ]);
    }

    /**
     * Login should return JWT for valid credentials.
     */
    public function test_user_can_login(): void
    {
        $user = User::factory()->create([
            'email' => 'test@example.com',
            'password' => 'Password123!',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'Password123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'expires_in',
            ]);
    }

    /**
     * Login should reject invalid credentials.
     */
    public function test_user_cannot_login_with_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'test@example.com',
            'password' => 'Password123!',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'test@example.com',
            'password' => 'WrongPassword123!',
        ]);

        $response->assertUnauthorized();
    }

    /**
     * Inactive users cannot log in.
     */
    public function test_inactive_user_cannot_login(): void
    {
        User::factory()->create([
            'email' => 'inactive@example.com',
            'password' => 'Password123!',
            'is_active' => false,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'inactive@example.com',
            'password' => 'Password123!',
        ]);

        $response->assertForbidden();
    }

    /**
     * Authenticated user can access profile.
     */
    public function test_authenticated_user_can_access_me(): void
    {
        $user = User::factory()->create();

        $token = auth('api')->login($user);

        $response = $this->withToken($token)
            ->getJson('/api/auth/me');

        $response->assertOk()
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.email', $user->email);
    }

    /**
     * Unauthenticated users cannot access profile.
     */
    public function test_guest_cannot_access_me(): void
    {
        $response = $this->getJson('/api/auth/me');

        $response->assertUnauthorized();
    }

    /**
     * Authenticated user can refresh token.
     */
    public function test_user_can_refresh_token(): void
    {
        $user = User::factory()->create();

        $token = auth('api')->login($user);

        $response = $this->withToken($token)
            ->postJson('/api/auth/refresh');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'expires_in',
            ]);
    }

    /**
     * An expired token can still be refreshed within the refresh TTL.
     */
    public function test_expired_token_can_be_refreshed(): void
    {
        $user = User::factory()->create();

        $token = auth('api')->login($user);

        $this->travel(config('jwt.ttl') + 1)->minutes();

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();

        $this->app['auth']->forgetGuards();

        $response = $this->withToken($token)
            ->postJson('/api/auth/refresh');

        $response->assertOk()
            ->assertJsonPath('data.user.id', $user->id);

        $this->app['auth']->forgetGuards();

        $this->withToken($response->json('access_token'))
            ->getJson('/api/auth/me')
            ->assertOk();
    }

    /**
     * Refresh without a token is rejected.
     */
    public function test_refresh_requires_token(): void
    {
        $this->postJson('/api/auth/refresh')
            ->assertUnauthorized();
    }

    /**
     * An inactive account cannot refresh its token.
     */
    public function test_inactive_account_cannot_refresh_token(): void
    {
        $user = User::factory()->create(['is_active' => false]);

        $token = auth('api')->login($user);

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->postJson('/api/auth/refresh')
            ->assertForbidden();
    }

    /**
     * Logout should invalidate the token.
     */
    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();

        $token = auth('api')->login($user);

        $response = $this->withToken($token)
            ->postJson('/api/auth/logout');

        $response->assertOk();

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    /**
     * Inactive account cannot use a previously issued token.
     */
    public function test_inactive_account_cannot_access_protected_api(): void
    {
        $user = User::factory()->create([
            'is_active' => false,
        ]);

        $token = auth('api')->login($user);

        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertForbidden();
    }
}
