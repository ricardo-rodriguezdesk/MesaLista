<?php

namespace Tests\Unit;

use App\Services\IvaService;
use PHPUnit\Framework\TestCase;

class IvaTotalesTest extends TestCase
{
    public function test_suma_el_desglose_de_varias_lineas_en_centavos(): void
    {
        $lineas = [
            (object) ['precio_unitario' => '95.00', 'tasa_iva' => '0.1600', 'cantidad' => 2],
            (object) ['precio_unitario' => '45.00', 'tasa_iva' => '0.1600', 'cantidad' => 1],
        ];

        $this->assertSame(
            ['subtotal' => 20258, 'iva' => 3242, 'total' => 23500],
            (new IvaService)->totales($lineas),
        );
    }

    public function test_sin_lineas_todo_es_cero(): void
    {
        $this->assertSame(['subtotal' => 0, 'iva' => 0, 'total' => 0], (new IvaService)->totales([]));
    }
}
