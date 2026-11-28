<?php

namespace App\Services;

use App\Models\Cuenta;
use App\Models\CuentaDetalle;
use App\Models\Mesa;
use App\Models\Pago;
use App\Models\Ticket;
use App\Models\Usuario;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Cobro de cuentas (RF-09): división por comensal, propina,
 * uno o varios métodos de pago y ticket con folio único.
 */
class CobroService
{
    public function __construct(private IvaService $iva)
    {
    }

    /**
     * Platillos por cobrar agrupados por comensal, con sus totales.
     * Sirve para que la caja divida la cuenta.
     */
    public function division(Cuenta $cuenta): array
    {
        $pendientes = $this->pendientes($cuenta)->load('producto');

        $grupos = $pendientes
            ->groupBy(fn (CuentaDetalle $d) => $d->comensal ?? 0)
            ->sortKeys()
            ->map(function (Collection $platillos, int $comensal) {
                $t = $this->iva->totales($platillos);

                return [
                    'comensal' => $comensal ?: null,
                    'platillos' => $platillos->map(fn (CuentaDetalle $d) => [
                        'id' => $d->id,
                        'producto' => $d->producto->nombre,
                        'cantidad' => $d->cantidad,
                        'importe' => round((float) $d->precio_unitario * $d->cantidad, 2),
                    ])->values(),
                    'subtotal' => $t['subtotal'] / 100,
                    'iva' => $t['iva'] / 100,
                    'total' => $t['total'] / 100,
                ];
            })
            ->values();

        return [
            'cuenta_id' => $cuenta->id,
            'total_por_cobrar' => $this->iva->totales($pendientes)['total'] / 100,
            'comensales' => $grupos,
        ];
    }

    /**
     * Cobra los platillos indicados (o todos los pendientes) y genera el ticket.
     * Cuando ya no quedan platillos por cobrar, la cuenta se cierra y la mesa queda libre.
     *
     * @param  array{platillos?: int[], propina?: float, pagos: array<int, array{metodo: string, monto: float, recibido?: ?float}>}  $datos
     */
    public function cobrar(Cuenta $cuenta, Usuario $cajero, array $datos): Ticket
    {
        return DB::transaction(function () use ($cuenta, $cajero, $datos) {
            $cuenta = Cuenta::whereKey($cuenta->id)->lockForUpdate()->firstOrFail();

            if (! in_array($cuenta->estado, [Cuenta::ABIERTA, Cuenta::CUENTA_PEDIDA], true)) {
                $this->error('cuenta', 'La cuenta ya está cerrada.');
            }

            $pendientes = $this->pendientes($cuenta);
            $seleccion = $this->seleccionar($pendientes, $datos['platillos'] ?? null);

            $totales = $this->iva->totales($seleccion);
            $propina = (int) round(((float) ($datos['propina'] ?? 0)) * 100);
            $pagos = $this->validarPagos($datos['pagos'], $totales['total'] + $propina);

            $ticket = Ticket::create([
                'cuenta_id' => $cuenta->id,
                'folio' => 'TMP'.Str::random(16),
                'subtotal' => $totales['subtotal'] / 100,
                'iva' => $totales['iva'] / 100,
                'propina' => $propina / 100,
                'total' => $totales['total'] / 100,
                'facturado' => false,
            ]);

            // Folio consecutivo a partir del id: ML000001, ML000002…
            $ticket->update(['folio' => sprintf('ML%06d', $ticket->id)]);

            CuentaDetalle::whereIn('id', $seleccion->pluck('id'))->update(['ticket_id' => $ticket->id]);

            foreach ($pagos as $pago) {
                $ticket->pagos()->create($pago + ['cajero_id' => $cajero->id]);
            }

            if ($pendientes->count() === $seleccion->count()) {
                $cuenta->update(['estado' => Cuenta::CERRADA, 'cerrada_en' => now()]);
                $cuenta->mesa->update(['estado' => Mesa::LIBRE]);
            }

            return $ticket;
        });
    }

    /**
     * Platillos de la cuenta que no están cancelados ni cobrados.
     */
    private function pendientes(Cuenta $cuenta): Collection
    {
        return $cuenta->detalles()
            ->where('estado', '!=', CuentaDetalle::CANCELADO)
            ->whereNull('ticket_id')
            ->orderBy('id')
            ->get();
    }

    private function seleccionar(Collection $pendientes, ?array $ids): Collection
    {
        if ($pendientes->isEmpty()) {
            $this->error('platillos', 'La cuenta no tiene platillos por cobrar.');
        }

        if ($ids === null) {
            return $pendientes;
        }

        $seleccion = $pendientes->whereIn('id', $ids)->values();

        if ($seleccion->count() !== count(array_unique($ids))) {
            $this->error('platillos', 'Algún platillo no pertenece a la cuenta, está cancelado o ya fue cobrado.');
        }

        return $seleccion;
    }

    /**
     * Los pagos deben sumar exactamente el total más la propina.
     * En efectivo se indica cuánto se recibió para calcular el cambio.
     *
     * @return array<int, array{metodo: string, monto: float, recibido: ?float, cambio: float}>
     */
    private function validarPagos(array $pagos, int $esperado): array
    {
        $suma = 0;
        $resultado = [];

        foreach ($pagos as $i => $pago) {
            $monto = (int) round(((float) $pago['monto']) * 100);
            $suma += $monto;

            $recibido = null;
            $cambio = 0;

            if ($pago['metodo'] === Pago::EFECTIVO) {
                if (! isset($pago['recibido'])) {
                    $this->error("pagos.$i.recibido", 'Indica cuánto efectivo se recibió.');
                }

                $recibido = (int) round(((float) $pago['recibido']) * 100);

                if ($recibido < $monto) {
                    $this->error("pagos.$i.recibido", 'El efectivo recibido es menor que el monto a pagar.');
                }

                $cambio = $recibido - $monto;
            }

            $resultado[] = [
                'metodo' => $pago['metodo'],
                'monto' => $monto / 100,
                'recibido' => $recibido === null ? null : $recibido / 100,
                'cambio' => $cambio / 100,
            ];
        }

        if ($suma !== $esperado) {
            $this->error('pagos', sprintf(
                'Los pagos suman $%s y el total con propina es $%s.',
                number_format($suma / 100, 2),
                number_format($esperado / 100, 2),
            ));
        }

        return $resultado;
    }

    private function error(string $campo, string $mensaje): never
    {
        throw ValidationException::withMessages([$campo => $mensaje]);
    }
}
