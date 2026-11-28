<?php

namespace App\Http\Requests;

use App\Models\Pago;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CobrarRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Si no se envían, se cobran todos los platillos pendientes
            'platillos' => ['sometimes', 'array', 'min:1'],
            'platillos.*' => ['integer', 'distinct'],
            'propina' => ['sometimes', 'numeric', 'decimal:0,2', 'min:0', 'max:99999.99'],
            'pagos' => ['required', 'array', 'min:1', 'max:5'],
            'pagos.*.metodo' => ['required', Rule::in([Pago::EFECTIVO, Pago::TARJETA, Pago::TRANSFERENCIA])],
            'pagos.*.monto' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:999999.99'],
            'pagos.*.recibido' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:999999.99'],
        ];
    }

    public function messages(): array
    {
        return [
            'pagos.required' => 'Indica al menos un pago.',
            'pagos.*.metodo.in' => 'El método de pago debe ser efectivo, tarjeta o transferencia.',
            'pagos.*.monto.min' => 'El monto de cada pago debe ser mayor a cero.',
            'propina.min' => 'La propina no puede ser negativa.',
            '*.decimal' => 'Los importes pueden tener máximo 2 decimales.',
        ];
    }
}
