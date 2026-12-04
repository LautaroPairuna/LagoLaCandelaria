"use client"

import { ArrowUpDown, Filter } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { filtrosDeEstado, filtrosDeLugar, ordenes, sinFiltros, type FiltrosDePuerta } from "@/lib/panel/filtros-puerta"

const campo = "h-9 min-w-0 flex-1 sm:flex-none rounded-full border border-panel-line bg-white pr-8 pl-3 text-sm font-semibold text-panel-ink"

/// Filtrar y ordenar las reservas del día. Cada cambio va a la dirección, así la lista
/// la arma el servidor y queda igual al recargar.
export function FiltrosDePuerta({ filtros }: { filtros: FiltrosDePuerta }) {
  const router = useRouter()
  const ruta = usePathname()
  const params = useSearchParams()

  function cambiar(clave: keyof FiltrosDePuerta, valor: string) {
    const nuevos = new URLSearchParams(params.toString())
    if (valor === sinFiltros[clave]) nuevos.delete(clave)
    else nuevos.set(clave, valor)
    router.replace(`${ruta}${nuevos.size ? `?${nuevos}` : ""}`, { scroll: false })
  }

  const filtrando = filtros.estado !== "todas" || filtros.lugar !== "todos"
  const selector = (clave: keyof FiltrosDePuerta, etiqueta: string, lista: readonly { id: string; nombre: string }[]) => (
    <label className="flex w-full items-center gap-1.5 text-xs font-semibold text-panel-muted sm:w-auto">
      <span className="flex w-20 shrink-0 items-center gap-1 sm:w-auto">
        {clave === "orden" ? <ArrowUpDown className="size-3.5" aria-hidden /> : null}
        {etiqueta}
      </span>
      <select value={filtros[clave]} onChange={(evento) => cambiar(clave, evento.target.value)} className={campo}>
        {lista.map((opcion) => (
          <option key={opcion.id} value={opcion.id}>
            {opcion.nombre}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-1 sm:w-auto lg:ml-auto">
      <Filter className="hidden size-4 text-panel-tostado sm:block" aria-hidden />
      {selector("estado", "Estado", filtrosDeEstado)}
      {selector("lugar", "Ubicación", filtrosDeLugar)}
      {selector("orden", "Ordenar", ordenes)}
      {filtrando ? (
        <button
          type="button"
          onClick={() => {
            const nuevos = new URLSearchParams(params.toString())
            for (const clave of ["estado", "lugar"]) nuevos.delete(clave)
            router.replace(`${ruta}${nuevos.size ? `?${nuevos}` : ""}`, { scroll: false })
          }}
          className="px-1 text-sm font-semibold text-panel-tostado underline-offset-4 hover:underline"
        >
          Quitar filtros
        </button>
      ) : null}
    </div>
  )
}
