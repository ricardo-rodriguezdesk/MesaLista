export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="flex h-full min-h-40 items-center justify-center gap-3 text-stone-500">
      <span className="size-5 animate-spin rounded-full border-2 border-stone-300 border-t-marca-600" />
      {texto}
    </div>
  )
}
