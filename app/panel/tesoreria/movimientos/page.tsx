import type { Metadata } from "next"
import Link from "next/link"

import { periodoDeCaja } from "@/app/panel/caja/periodo"
import { SelectorDePeriodo } from "@/components/panel/caja/partes"
import { PestanasDeTesoreria, TablaDeMovimientos } from "@/components/panel/tesoreria/partes"
import { exigirPanel } from "@/lib/panel/sesion"
import { nombreDeTipo, type TipoDeMovimiento } from "@/lib/panel/tesoreria"
import { datosDeTesoreria } from "@/lib/panel/tesoreria-datos"
import { hoyEnElPredio } from "@/lib/predio/fechas"
import { cn } from "cn"

export const metadata: Metadata = { title: "Movimientos · Tesorería" }

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

const tipos = Object.keys(nombreDeTipo) as TipoDeMovimiento[]

/// Todos los movimientos de todas las cajas, con los cobros, filtrables por tipo.
export default async function MovimientosDeTesoreria({ searchParams }: PageProps<"/panel/tesoreria/movimientos">) {
  await exigirPanel("tesoreria")
  const busqueda = await searchParams
  const hoy = hoyEnElPredio()
  const { desde, hasta } = periodoDeCaja(primero(busqueda.desde), primero(busqueda.hasta), hoy)
  const pedido = primero(busqueda.tipo)
  const tipo = tipos.find((item) => item === pedido) ?? null
  const { cuentas, renglones } = await datosDeTesoreria(hasta)
  const visibles = renglones.filter((renglon) => renglon.fecha >= desde && (!tipo || renglon.tipo === tipo))
  const enlace = (elegido: TipoDeMovimiento | null) => `/panel/tesoreria/movimientos?${new URLSearchParams({ desde, hasta, ...(elegido ? { tipo: elegido } : {}) })}`

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Tesorería</h1>
      <p className="mt-1 text-sm text-panel-muted">Todos los movimientos de todas las cajas, con los cobros de Puerta, el bar y el restaurante.</p>
      <PestanasDeTesoreria activa="movimientos" desde={desde} hasta={hasta} />
      <SelectorDePeriodo ruta="/panel/tesoreria/movimientos" hoy={hoy} desde={desde} hasta={hasta} extras={tipo ? { tipo } : {}} />

      <nav aria-label="Tipo" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 text-sm md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
        {[null, ...tipos].map((item) => (
          <Link
            key={item ?? "todos"}
            href={enlace(item)}
            aria-current={item === tipo ? "page" : undefined}
            className={cn("shrink-0 rounded-full border border-panel-line px-4 py-2 font-semibold", item === tipo ? "border-panel-verde bg-panel-verde text-white" : "bg-white hover:border-panel-muted")}
          >
            {item ? nombreDeTipo[item] : "Todos"}
          </Link>
        ))}
      </nav>
      <div className="mt-4">
        <TablaDeMovimientos renglones={visibles} cuentas={cuentas} />
      </div>
    </main>
  )
}
