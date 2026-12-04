import type { Metadata } from "next"

import { Cajas, Conceptos, Cuentas, ListaDeSocios } from "@/components/panel/tesoreria/configurar"
import { PestanasDeTesoreria } from "@/components/panel/tesoreria/partes"
import { libroDeCaja } from "@/lib/panel/caja"
import type { Seccion } from "@/lib/panel/libro-caja"
import { exigirPanel } from "@/lib/panel/sesion"
import { CLAVE_DE_CONCEPTOS, CLAVE_DE_SOCIOS, conceptosGuardados, sociosGuardados } from "@/lib/panel/tesoreria"
import { hoyEnElPredio } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"

export const metadata: Metadata = { title: "Configurar tesorería" }

const cajas: { seccion: Seccion; nombre: string }[] = [
  { seccion: "reservas", nombre: "Caja Puerta" },
  { seccion: "bar", nombre: "Caja Bar" },
  { seccion: "restaurante", nombre: "Caja Restaurante" },
  { seccion: "predio", nombre: "Caja Principal" },
]

export default async function Configurar() {
  await exigirPanel("tesoreria")
  const hoy = hoyEnElPredio()
  const [cuentas, estados, conceptos, socios, ...libros] = await Promise.all([
    db().cuentaBancaria.findMany({ orderBy: { id: "asc" }, select: { id: true, nombre: true, tipo: true, alias: true, cbu: true, activa: true, paraCobrar: true, saldoInicial: true } }),
    db().caja.findMany({ select: { seccion: true, estado: true, saldoInicial: true } }),
    db().contenido.findUnique({ where: { clave: CLAVE_DE_CONCEPTOS }, select: { valor: true, actualizadoEn: true } }),
    db().contenido.findUnique({ where: { clave: CLAVE_DE_SOCIOS }, select: { valor: true, actualizadoEn: true } }),
    ...cajas.map((caja) => libroDeCaja(hoy, hoy, [caja.seccion])),
  ])

  const filas = cajas.map((caja, indice) => {
    const guardada = estados.find((item) => item.seccion === caja.seccion)
    const efectivo = libros[indice].resumen.find((item) => item.id === "EFECTIVO")?.balance ?? 0
    return { ...caja, estado: guardada?.estado ?? "ACTIVA", saldoInicial: guardada?.saldoInicial ?? 0, efectivo }
  })

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Configurar cajas, cuentas y conceptos</h1>
      <p className="mt-1 text-sm text-panel-muted">Agregar, pausar o cerrar cajas y cuentas, y los conceptos de caja. Nada se borra: el historial queda.</p>
      <PestanasDeTesoreria activa="configurar" />
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Cuentas cuentas={cuentas} />
        <Cajas cajas={filas} />
        <Conceptos inicial={conceptosGuardados(conceptos?.valor)} version={conceptos?.actualizadoEn.toISOString() ?? null} />
        <ListaDeSocios inicial={sociosGuardados(socios?.valor)} version={socios?.actualizadoEn.toISOString() ?? null} />
      </div>
    </main>
  )
}
