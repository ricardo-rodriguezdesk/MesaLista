<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BitacoraController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\CobroController;
use App\Http\Controllers\Api\CocinaController;
use App\Http\Controllers\Api\CroquisController;
use App\Http\Controllers\Api\CuentaController;
use App\Http\Controllers\Api\EmpleadoController;
use App\Http\Controllers\Api\GoogleAuthController;
use App\Http\Controllers\Api\MenuController;
use App\Http\Controllers\Api\MesaController;
use App\Http\Controllers\Api\ProductoController;
use App\Http\Controllers\Api\RolController;
use App\Http\Controllers\Api\ZonaController;
use App\Models\Rol;
use Illuminate\Support\Facades\Route;

/*
| Rutas de la API REST de MesaLista (prefijo /api).
| El administrador tiene acceso a todas las rutas protegidas.
*/

Route::prefix('auth')->group(function () {
    // Personal: usuario y PIN. Máximo 5 intentos por minuto.
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');

    // Administrador: Google OAuth 2.0
    Route::get('google/redirect', [GoogleAuthController::class, 'redirect']);
    Route::get('google/callback', [GoogleAuthController::class, 'callback']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    // Todo el personal: consulta del menú y del croquis
    Route::middleware('rol:'.implode(',', [Rol::CAJERO, Rol::MESERO, Rol::COCINA]))->group(function () {
        Route::get('menu', MenuController::class);
        Route::get('croquis', [CroquisController::class, 'index']);

        Route::get('categorias', [CategoriaController::class, 'index']);
        Route::get('categorias/{categoria}', [CategoriaController::class, 'show']);

        Route::get('productos', [ProductoController::class, 'index']);
        Route::get('productos/{producto}', [ProductoController::class, 'show']);
    });

    // Meseros y caja: comandas
    Route::middleware('rol:'.implode(',', [Rol::MESERO, Rol::CAJERO]))->group(function () {
        Route::get('cuentas', [CuentaController::class, 'index']);
        Route::post('cuentas', [CuentaController::class, 'store']);
        Route::get('cuentas/{cuenta}', [CuentaController::class, 'show']);
        Route::post('cuentas/{cuenta}/platillos', [CuentaController::class, 'agregarPlatillos']);
        Route::post('cuentas/{cuenta}/pedir-cuenta', [CuentaController::class, 'pedirCuenta']);
        Route::post('cuentas/{cuenta}/cancelar', [CuentaController::class, 'cancelarCuenta']);
        Route::patch('platillos/{detalle}/entregar', [CocinaController::class, 'entregar']);
        Route::post('platillos/{detalle}/cancelar', [CuentaController::class, 'cancelarPlatillo']);
    });

    // Caja: cobro y tickets
    Route::middleware('rol:'.Rol::CAJERO)->group(function () {
        Route::get('cuentas/{cuenta}/division', [CobroController::class, 'division']);
        Route::post('cuentas/{cuenta}/cobrar', [CobroController::class, 'cobrar']);
        Route::get('tickets/{ticket}', [CobroController::class, 'ticket']);
    });

    // Cocina
    Route::middleware('rol:'.Rol::COCINA)->group(function () {
        Route::get('cocina/pedidos', [CocinaController::class, 'index']);
        Route::patch('cocina/pedidos/{detalle}', [CocinaController::class, 'actualizar']);
    });

    // Solo administrador
    Route::middleware('rol:'.Rol::ADMINISTRADOR)->group(function () {
        Route::get('roles', RolController::class);
        Route::get('bitacora', BitacoraController::class);

        // DELETE desactiva (no borra) para conservar el historial
        Route::apiResource('empleados', EmpleadoController::class)
            ->parameters(['empleados' => 'usuario']);

        Route::apiResource('categorias', CategoriaController::class)
            ->except(['index', 'show']);

        Route::apiResource('productos', ProductoController::class)
            ->except(['index', 'show']);

        // Editor del croquis
        Route::put('croquis', [CroquisController::class, 'guardar']);
        Route::apiResource('zonas', ZonaController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('mesas', MesaController::class);
    });
});
