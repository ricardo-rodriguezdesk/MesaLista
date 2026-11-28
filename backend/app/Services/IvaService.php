<?php

namespace App\Services;

/**
 * Cálculo del IVA (RF-04).
 *
 * En México el precio del menú ya incluye IVA, así que el cálculo va
 * "hacia atrás": del precio final se obtiene el precio antes de IVA.
 * Se trabaja en centavos (enteros) para evitar errores de redondeo
 * con números decimales, y el IVA se obtiene por diferencia para que
 * precio_sin_iva + iva siempre sea exactamente el precio final.
 */
class IvaService
{
    public const TASA_GENERAL = 0.16;

    /**
     * @return array{precio_sin_iva: float, iva: float, precio: float}
     */
    public function desglosar(float|string $precio, float|string $tasa = self::TASA_GENERAL, int $cantidad = 1): array
    {
        $centavos = (int) round((float) $precio * 100) * $cantidad;
        $base = (int) round($centavos / (1 + (float) $tasa));

        return [
            'precio_sin_iva' => $base / 100.0,
            'iva' => ($centavos - $base) / 100.0,
            'precio' => $centavos / 100.0,
        ];
    }

    /**
     * Suma el desglose de varias líneas (platillos de una cuenta o de un ticket).
     * Cada línea se desglosa por separado y se suma en centavos.
     *
     * @param  iterable<object{precio_unitario: mixed, tasa_iva: mixed, cantidad: int}>  $lineas
     * @return array{subtotal: int, iva: int, total: int} Importes en centavos
     */
    public function totales(iterable $lineas): array
    {
        $totales = ['subtotal' => 0, 'iva' => 0, 'total' => 0];

        foreach ($lineas as $linea) {
            $d = $this->desglosar($linea->precio_unitario, $linea->tasa_iva, $linea->cantidad);

            $totales['subtotal'] += (int) round($d['precio_sin_iva'] * 100);
            $totales['iva'] += (int) round($d['iva'] * 100);
            $totales['total'] += (int) round($d['precio'] * 100);
        }

        return $totales;
    }
}
