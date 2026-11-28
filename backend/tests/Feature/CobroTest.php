<?php

namespace Tests\Feature;

use App\Models\Categoria;
use App\Models\Cuenta;
use App\Models\CuentaDetalle;
use App\Models\Mesa;
use App\Models\Producto;
use App\Models\Rol;
use App\Models\Ticket;
use App\Models\Usuario;
use App\Models\Zona;
use App\Services\ComandaService;
use Database\Seeders\RolSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CobroTest extends TestCase
{
    use RefreshDatabase;

    private Usuario $cajero;

    private Usuario $mesero;

    private Mesa $mesa;

    private Cuenta $cuenta;

    private CuentaDetalle $pastor;

    private CuentaDetalle $horchata;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolSeeder::class);
        $this->cajero = $this->crearUsuario(Rol::CAJERO, 'caja1');
        $this->mesero = $this->crearUsuario(Rol::MESERO, 'mesero1');

        $this->mesa = Mesa::create(['zona_id' => Zona::create(['nombre' => 'Salón'])->id, 'nombre' => 'M1'])->refresh();
        $categoria = Categoria::create(['nombre' => 'Menú']);
        $pastor = Producto::create(['categoria_id' => $categoria->id, 'nombre' => 'Tacos al pastor', 'precio' => 95]);
        $horchata = Producto::create(['categoria_id' => $categoria->id, 'nombre' => 'Horchata', 'precio' => 45]);

        // Comensal 1: 2 órdenes de pastor ($190). Comensal 2: 1 horchata ($45). Total $235.
        $comandas = app(ComandaService::class);
        $cuenta = $comandas->abrirCuenta($this->mesero, $this->mesa->id, 2);
        $comandas->agregarPlatillos($cuenta, [
            ['producto_id' => $pastor->id, 'cantidad' => 2, 'comensal' => 1],
            ['producto_id' => $horchata->id, 'cantidad' => 1, 'comensal' => 2],
        ]);
        $this->cuenta = $comandas->pedirCuenta($cuenta);

        $this->pastor = CuentaDetalle::where('producto_id', $pastor->id)->sole();
        $this->horchata = CuentaDetalle::where('producto_id', $horchata->id)->sole();
    }

    private function crearUsuario(string $rol, string $usuario): Usuario
    {
        return Usuario::create([
            'rol_id' => Rol::where('nombre', $rol)->value('id'),
            'nombre' => ucfirst($usuario),
            'usuario' => $usuario,
            'pin' => '1234',
            'activo' => true,
        ]);
    }

    private function cobrar(array $datos)
    {
        return $this->actingAs($this->cajero, 'sanctum')
            ->postJson("/api/cuentas/{$this->cuenta->id}/cobrar", $datos);
    }

    public function test_cobra_la_cuenta_completa_en_efectivo_con_propina(): void
    {
        $this->cobrar([
            'propina' => 25,
            'pagos' => [['metodo' => 'efectivo', 'monto' => 260, 'recibido' => 300]],
        ])
            ->assertCreated()
            ->assertJsonPath('data.folio', fn ($folio) => (bool) preg_match('/^ML\d{6}$/', $folio))
            ->assertJsonPath('data.mesa', 'M1')
            ->assertJsonPath('data.subtotal', 202.58)
            ->assertJsonPath('data.iva', 32.42)
            ->assertJsonPath('data.total', 235)
            ->assertJsonPath('data.propina', 25)
            ->assertJsonPath('data.total_pagado', 260)
            ->assertJsonPath('data.cambio', 40)
            ->assertJsonCount(2, 'data.platillos');

        $this->assertSame(Cuenta::CERRADA, $this->cuenta->fresh()->estado);
        $this->assertNotNull($this->cuenta->fresh()->cerrada_en);
        $this->assertSame(Mesa::LIBRE, $this->mesa->fresh()->estado);
    }

    public function test_los_pagos_deben_cuadrar_con_el_total(): void
    {
        $this->cobrar(['pagos' => [['metodo' => 'tarjeta', 'monto' => 200]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors('pagos');

        $this->assertSame(0, Ticket::count());
        $this->assertSame(Mesa::CUENTA_PEDIDA, $this->mesa->fresh()->estado);
    }

    public function test_en_efectivo_se_indica_cuanto_se_recibio(): void
    {
        $this->cobrar(['pagos' => [['metodo' => 'efectivo', 'monto' => 235]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors('pagos.0.recibido');

        $this->cobrar(['pagos' => [['metodo' => 'efectivo', 'monto' => 235, 'recibido' => 200]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors('pagos.0.recibido');
    }

    public function test_acepta_pago_mixto_con_tarjeta_y_efectivo(): void
    {
        $this->cobrar([
            'pagos' => [
                ['metodo' => 'tarjeta', 'monto' => 100],
                ['metodo' => 'efectivo', 'monto' => 135, 'recibido' => 200],
            ],
        ])
            ->assertCreated()
            ->assertJsonCount(2, 'data.pagos')
            ->assertJsonPath('data.cambio', 65);
    }

    public function test_la_division_agrupa_los_platillos_por_comensal(): void
    {
        $this->actingAs($this->cajero, 'sanctum')
            ->getJson("/api/cuentas/{$this->cuenta->id}/division")
            ->assertOk()
            ->assertJsonPath('data.total_por_cobrar', 235)
            ->assertJsonCount(2, 'data.comensales')
            ->assertJsonPath('data.comensales.0.comensal', 1)
            ->assertJsonPath('data.comensales.0.total', 190)
            ->assertJsonPath('data.comensales.1.comensal', 2)
            ->assertJsonPath('data.comensales.1.total', 45);
    }

    public function test_cuenta_dividida_cada_comensal_paga_su_parte(): void
    {
        // Comensal 1 paga con tarjeta: la cuenta sigue abierta
        $primero = $this->cobrar([
            'platillos' => [$this->pastor->id],
            'pagos' => [['metodo' => 'tarjeta', 'monto' => 190]],
        ])->assertCreated()->assertJsonPath('data.total', 190)->json('data.folio');

        $this->assertSame(Cuenta::CUENTA_PEDIDA, $this->cuenta->fresh()->estado);
        $this->assertSame(Mesa::CUENTA_PEDIDA, $this->mesa->fresh()->estado);

        // Comensal 2 paga el resto en efectivo: la cuenta se cierra
        $segundo = $this->cobrar([
            'pagos' => [['metodo' => 'efectivo', 'monto' => 45, 'recibido' => 50]],
        ])->assertCreated()->assertJsonPath('data.total', 45)->json('data.folio');

        $this->assertNotSame($primero, $segundo);
        $this->assertSame(Cuenta::CERRADA, $this->cuenta->fresh()->estado);
        $this->assertSame(Mesa::LIBRE, $this->mesa->fresh()->estado);
    }

    public function test_un_platillo_no_se_cobra_dos_veces(): void
    {
        $this->cobrar(['platillos' => [$this->pastor->id], 'pagos' => [['metodo' => 'tarjeta', 'monto' => 190]]])
            ->assertCreated();

        $this->cobrar(['platillos' => [$this->pastor->id], 'pagos' => [['metodo' => 'tarjeta', 'monto' => 190]]])
            ->assertStatus(422)
            ->assertJsonValidationErrors('platillos');
    }

    public function test_un_platillo_cobrado_ya_no_se_puede_cancelar(): void
    {
        $this->cobrar(['platillos' => [$this->pastor->id], 'pagos' => [['metodo' => 'tarjeta', 'monto' => 190]]]);

        $this->actingAs($this->mesero, 'sanctum')
            ->postJson("/api/platillos/{$this->pastor->id}/cancelar", ['motivo' => 'Ya no lo quiere'])
            ->assertStatus(422);
    }

    public function test_los_platillos_cancelados_no_se_cobran(): void
    {
        $this->actingAs($this->mesero, 'sanctum')
            ->postJson("/api/platillos/{$this->horchata->id}/cancelar", ['motivo' => 'Se terminó la horchata']);

        $this->cobrar(['pagos' => [['metodo' => 'tarjeta', 'monto' => 190]]])
            ->assertCreated()
            ->assertJsonPath('data.total', 190)
            ->assertJsonCount(1, 'data.platillos');
    }

    public function test_el_mesero_no_puede_cobrar(): void
    {
        $this->actingAs($this->mesero, 'sanctum')
            ->postJson("/api/cuentas/{$this->cuenta->id}/cobrar", ['pagos' => [['metodo' => 'tarjeta', 'monto' => 235]]])
            ->assertForbidden();
    }

    public function test_la_caja_consulta_un_ticket(): void
    {
        $id = $this->cobrar(['pagos' => [['metodo' => 'transferencia', 'monto' => 235]]])->json('data.id');

        $this->actingAs($this->cajero, 'sanctum')
            ->getJson("/api/tickets/{$id}")
            ->assertOk()
            ->assertJsonPath('data.platillos.0.producto', 'Tacos al pastor')
            ->assertJsonPath('data.pagos.0.metodo', 'transferencia')
            ->assertJsonPath('data.facturado', false);
    }
}
