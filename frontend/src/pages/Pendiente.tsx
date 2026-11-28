/** Pantalla provisional mientras se construye cada módulo. */
export function Pendiente({ titulo }: { titulo: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      <p className="mt-2 text-stone-500">Esta pantalla se construye en los siguientes pasos.</p>
    </div>
  )
}
