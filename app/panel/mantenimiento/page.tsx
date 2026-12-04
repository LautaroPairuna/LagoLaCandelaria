import type { Metadata } from "next"

import { Tareas } from "@/components/panel/mantenimiento/tareas"
import { Vencimientos } from "@/components/panel/mantenimiento/vencimientos"
import { DIAS_DE_AVISO, PRIORIDADES } from "@/lib/panel/mantenimiento"
import { exigirPanel } from "@/lib/panel/sesion"
import { deFechaDb, hoyEnElPredio } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"

export const metadata: Metadata = { title: "Mantenimiento" }

export default async function Mantenimiento() {
  await exigirPanel("mantenimiento")
  const [tareas, vencimientos] = await Promise.all([
    db().tareaDeMantenimiento.findMany({ orderBy: [{ creadoEn: "desc" }] }),
    db().vencimiento.findMany({ orderBy: [{ vence: "asc" }] }),
  ])
  const orden = (estado: string) => (estado === "HECHO" ? 1 : 0)
  const ordenadas = [...tareas].sort((a, b) => orden(a.estado) - orden(b.estado) || PRIORIDADES.indexOf(a.prioridad) - PRIORIDADES.indexOf(b.prioridad))

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Mantenimiento</h1>
      <p className="mt-1 text-sm text-panel-muted">Las tareas del predio y los vencimientos. Lo que vence en los próximos {DIAS_DE_AVISO} días aparece en Hoy.</p>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Tareas tareas={ordenadas.map(({ id, tarea, lugar, prioridad, aCargo, estado }) => ({ id, tarea, lugar, prioridad, aCargo, estado }))} />
        <Vencimientos hoy={hoyEnElPredio()} vencimientos={vencimientos.map(({ id, nombre, vence }) => ({ id, nombre, vence: deFechaDb(vence) }))} />
      </div>
    </main>
  )
}
