<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Relaciona cada platillo con el ticket en el que se cobró.
 * Así una cuenta se puede dividir en varios tickets (uno por comensal)
 * y se sabe qué platillos faltan por cobrar.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cuenta_detalle', function (Blueprint $table) {
            $table->unsignedBigInteger('ticket_id')->nullable()->after('cuenta_id')->index();
        });

        // SQLite (pruebas) no permite agregar llaves foráneas a una tabla existente
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('cuenta_detalle', function (Blueprint $table) {
                $table->foreign('ticket_id')->references('id')->on('tickets')->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            Schema::table('cuenta_detalle', function (Blueprint $table) {
                $table->dropForeign(['ticket_id']);
            });
        }

        Schema::table('cuenta_detalle', function (Blueprint $table) {
            $table->dropColumn('ticket_id');
        });
    }
};
