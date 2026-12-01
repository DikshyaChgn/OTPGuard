<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::create('otp_challenges', function (Blueprint $table) {
        $table->uuid('id')->primary();
        $table->foreignId('application_id')->constrained()->cascadeOnDelete();
        $table->string('recipient', 16);
        $table->string('code_hash');
        $table->timestamp('expires_at');
        $table->unsignedTinyInteger('failed_attempts')->default(0);
        $table->timestamp('consumed_at')->nullable();
        $table->timestamps();

        $table->index(['application_id', 'recipient', 'created_at']);
    });
}

public function down(): void
{
    Schema::dropIfExists('otp_challenges');
}
};
