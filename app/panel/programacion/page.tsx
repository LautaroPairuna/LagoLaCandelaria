import type { Metadata } from "next"

import { TablaDeProgramacion } from "@/components/panel/programacion/tabla"
import { CLAVE_DE_PROGRAMACION, programacionGuardada } from "@/lib/contenido/programacion"
import { exigirPanel } from "@/lib/panel/sesion"
import { db } from "@/lib/prisma"

export const metadata: Metadata = { title: "Programación de actividades" }

export default async function Programacion() {
  await exigirPanel("programacion")
  const fila = await db().contenido.findUnique({ where: { clave: CLAVE_DE_PROGRAMACION }, select: { valor: true, actualizadoEn: true } })

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Programación de actividades</h1>
      <p className="mt-1 text-sm text-panel-muted">Con la entrada se hacen todas las actividades habilitadas de cada propuesta. No se cobran aparte y no tienen cupo.</p>
      <TablaDeProgramacion inicial={programacionGuardada(fila?.valor)} version={fila?.actualizadoEn.toISOString() ?? null} />
    </main>
  )
}
