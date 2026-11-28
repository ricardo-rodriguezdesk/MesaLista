import { dinero } from '../../lib/formato'
import type { Ticket } from '../../lib/tipos'

const METODO: Record<string, string> = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' }

/** Ticket con folio, listo para imprimir. Incluye la liga para autofacturar. */
export function TicketVista({ ticket }: { ticket: Ticket }) {
  const fecha = ticket.fecha ? new Date(ticket.fecha).toLocaleString('es-MX') : ''

  return (
    <div className="mx-auto w-full max-w-xs bg-white p-4 font-mono text-sm text-stone-900">
      <div className="text-center">
        <div className="text-lg font-bold">MesaLista</div>
        <div>Folio {ticket.folio}</div>
        <div>{fecha}</div>
        <div>
          Mesa {ticket.mesa} · {ticket.mesero}
        </div>
      </div>

      <hr className="my-3 border-dashed border-stone-400" />
      {ticket.platillos.map((p, i) => (
        <div key={i} className="flex justify-between gap-2">
          <span>
            {p.cantidad} {p.producto}
          </span>
          <span>{dinero(p.importe)}</span>
        </div>
      ))}

      <hr className="my-3 border-dashed border-stone-400" />
      <Fila etiqueta="Subtotal" valor={ticket.subtotal} />
      <Fila etiqueta="IVA 16 %" valor={ticket.iva} />
      <Fila etiqueta="Total" valor={ticket.total} fuerte />
      {ticket.propina > 0 && <Fila etiqueta="Propina" valor={ticket.propina} />}

      <hr className="my-3 border-dashed border-stone-400" />
      {ticket.pagos.map((p, i) => (
        <div key={i}>
          <Fila etiqueta={METODO[p.metodo]} valor={p.monto} />
          {p.recibido !== null && <Fila etiqueta="  Recibido" valor={p.recibido} />}
        </div>
      ))}
      {ticket.cambio > 0 && <Fila etiqueta="Cambio" valor={ticket.cambio} fuerte />}

      <hr className="my-3 border-dashed border-stone-400" />
      <p className="text-center text-xs">
        Factura tu consumo en
        <br />
        <strong>{window.location.host}/facturar</strong>
        <br />
        con el folio <strong>{ticket.folio}</strong>
      </p>
    </div>
  )
}

function Fila({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: number; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between ${fuerte ? 'font-bold' : ''}`}>
      <span className="whitespace-pre">{etiqueta}</span>
      <span>{dinero(valor)}</span>
    </div>
  )
}
