<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('application_api_keys', function (Blueprint $table) {
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('application_api_keys', function (Blueprint $table) {
            $table->dropColumn([
                'last_used_at',
                'revoked_at',
            ]);
        });
    }
};