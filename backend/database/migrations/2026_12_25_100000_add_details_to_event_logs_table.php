<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('event_logs', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->after('id')
                ->constrained()
                ->cascadeOnDelete();
            $table->string('name', 120)->after('user_id');
            $table->string('type', 20)->default('info')->after('name')->index();
            $table->json('payload')->nullable()->after('type');
            $table->string('status', 20)->default('pending')->after('payload')->index();
            $table->timestamp('processed_at')->nullable()->after('status');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::table('event_logs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropIndex(['type']);
            $table->dropIndex(['status']);
            $table->dropIndex(['created_at']);
            $table->dropColumn(['name', 'type', 'payload', 'status', 'processed_at']);
        });
    }
};
