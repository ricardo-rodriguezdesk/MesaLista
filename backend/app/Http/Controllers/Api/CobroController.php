<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CobrarRequest;
use App\Http\Resources\TicketResource;
use App\Models\Cuenta;
use App\Models\Ticket;
use App\Services\CobroService;
use Illuminate\Http\JsonResponse;

class CobroController extends Controller
{
    public function __construct(private CobroService $cobro)
    {
    }

    /**
     * Platillos por cobrar agrupados por comensal, para dividir la cuenta.
     */
    public function division(Cuenta $cuenta): JsonResponse
    {
        return response()->json(['data' => $this->cobro->division($cuenta)]);
    }

    /**
     * Cobra la cuenta completa, o solo los platillos indicados (cuenta dividida),
     * con propina y uno o varios métodos de pago. Genera el ticket con folio.
     */
    public function cobrar(CobrarRequest $request, Cuenta $cuenta): JsonResponse
    {
        $ticket = $this->cobro->cobrar($cuenta, $request->user(), $request->validated());

        return (new TicketResource($this->cargar($ticket)))->response()->setStatusCode(201);
    }

    /**
     * Ticket con sus platillos y pagos.
     */
    public function ticket(Ticket $ticket): TicketResource
    {
        return new TicketResource($this->cargar($ticket));
    }

    private function cargar(Ticket $ticket): Ticket
    {
        return $ticket->fresh(['cuenta.mesa', 'cuenta.mesero', 'detalles.producto', 'pagos']);
    }
}
