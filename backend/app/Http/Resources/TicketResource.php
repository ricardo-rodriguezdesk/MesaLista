<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Ticket listo para imprimir o mostrar: platillos, desglose de IVA, propina y pagos.
 */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'folio' => $this->folio,
            'fecha' => $this->created_at?->toIso8601String(),
            'cuenta_id' => $this->cuenta_id,
            'mesa' => $this->cuenta?->mesa?->nombre,
            'mesero' => $this->cuenta?->mesero?->nombre,
            'platillos' => $this->whenLoaded('detalles', fn () => $this->detalles->map(fn ($d) => [
                'producto' => $d->producto?->nombre,
                'cantidad' => $d->cantidad,
                'precio_unitario' => (float) $d->precio_unitario,
                'importe' => round((float) $d->precio_unitario * $d->cantidad, 2),
            ])),
            'subtotal' => (float) $this->subtotal,
            'iva' => (float) $this->iva,
            'total' => (float) $this->total,
            'propina' => (float) $this->propina,
            'total_pagado' => round((float) $this->total + (float) $this->propina, 2),
            'pagos' => $this->whenLoaded('pagos', fn () => $this->pagos->map(fn ($p) => [
                'metodo' => $p->metodo,
                'monto' => (float) $p->monto,
                'recibido' => $p->recibido === null ? null : (float) $p->recibido,
                'cambio' => (float) $p->cambio,
            ])),
            'cambio' => $this->whenLoaded('pagos', fn () => (float) $this->pagos->sum('cambio')),
            'facturado' => $this->facturado,
        ];
    }
}
