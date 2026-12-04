import type { Metadata } from "next"
import Link from "next/link"

import { periodoDeCaja } from "@/app/panel/caja/periodo"
import { SelectorDePeriodo, textoDelPeriodo } from "@/components/panel/caja/partes"
import { PestanasDeTesoreria } from "@/components/panel/tesoreria/partes"
import { exigirPanel } from "@/lib/panel/sesion"
import { resumenDeLugar, saldoInicialDe, type FiltroDeLugar } from "@/lib/panel/tesoreria"
import { datosDeTesoreria } from "@/lib/panel/tesoreria-datos"
import { hoyEnElPredio } from "@/lib/predio/fechas"
import { pesos } from "@/lib/predio/tarifas"
import { cn } from "cn"

export const metadata: Metadata = { title: "Tesorería" }

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

const etiqueta = "rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"

/// Cajas y bancos: todas las cajas y las cuentas del Lago con su saldo y lo que entró y
/// salió en el período. Cada una se abre con sus movimientos.
export default async function Tesoreria({ searchParams }: PageProps<"/panel/tesoreria">) {
  await exigirPanel("tesoreria")
  const params = await searchParams
  const hoy = hoyEnElPredio()
  const { desde, hasta } = periodoDeCaja(primero(params.desde), primero(params.hasta), hoy)
  const { cuentas, cajas, renglones } = await datosDeTesoreria(hasta)
  const periodo = `desde=${desde}&hasta=${hasta}`

  const resumen = (filtro: FiltroDeLugar) => resumenDeLugar(renglones, filtro, desde, hasta, saldoInicialDe(filtro, cajas, cuentas))
  const visibles = cajas.filter((caja) => caja.estado !== "CERRADA")
  const total = resumen({})
  const efectivo = resumen({ cuentaId: null })

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Tesorería</h1>
      <p className="mt-1 text-sm text-panel-muted">Todas las cajas y los bancos del Lago. Tocá una para ver sus movimientos.</p>
      <PestanasDeTesoreria activa="cajas" desde={desde} hasta={hasta} />
      <SelectorDePeriodo ruta="/panel/tesoreria" hoy={hoy} desde={desde} hasta={hasta} />

      <dl className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl bg-panel-verde px-5 py-4 text-white">
          <dt className="text-xs font-bold tracking-wide text-white/75 uppercase">Total del Lago</dt>
          <dd className="font-display mt-1 text-3xl tracking-tight tabular-nums">{pesos(total.final)}</dd>
        </div>
        <Cifra termino="Efectivo en cajas" valor={efectivo.final} />
        {cuentas
          .filter((cuenta) => cuenta.activa)
          .map((cuenta) => (
            <Cifra key={cuenta.id} termino={cuenta.nombre} valor={resumen({ cuentaId: cuenta.id }).final} />
          ))}
      </dl>
      <p className="mt-2 text-xs text-panel-muted">Saldos al {textoDelPeriodo(hasta, hasta).toLowerCase()}. Lo que entró y salió es de {textoDelPeriodo(desde, hasta).toLowerCase()}.</p>

      <h2 className="mt-8 text-sm font-bold tracking-wide text-panel-tostado uppercase">Cajas</h2>
      <ul className="mt-3 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {visibles.map((caja) => {
          const enEfectivo = resumen({ seccion: caja.seccion, cuentaId: null })
          const todo = resumen({ seccion: caja.seccion })
          const cantidad = renglones.filter((renglon) => !renglon.anuladoEn && renglon.fecha >= desde && renglon.fecha <= hasta && (renglon.seccion === caja.seccion || renglon.destinoSeccion === caja.seccion)).length
          return (
            <li key={caja.seccion}>
              <Link href={`/panel/tesoreria/caja/${caja.seccion}?${periodo}`} className="flex h-full flex-col rounded-3xl bg-white p-5 hover:ring-2 hover:ring-panel-line">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">{caja.nombre}</h3>
                  {caja.estado === "PAUSA" ? <span className={cn(etiqueta, "bg-[#f1ede6] text-panel-muted")}>En pausa</span> : <span className="text-xs text-panel-muted">{cantidad} mov.</span>}
                </div>
                <p className="font-display mt-2 text-3xl tracking-tight tabular-nums">{pesos(enEfectivo.final)}</p>
                <p className="text-xs text-panel-muted">en efectivo</p>
                <p className="mt-3 text-sm tabular-nums">
                  <span className="text-[#1c6b35]">+ {pesos(enEfectivo.ingresos)}</span> · <span className="text-[#b3261e]">− {pesos(enEfectivo.egresos)}</span>
                </p>
                <p className="mt-1 text-sm text-panel-muted tabular-nums">Cobrado por banco: {pesos(todo.ingresos - enEfectivo.ingresos)}</p>
                <span className="mt-4 text-sm font-semibold text-panel-tostado">Ver ›</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <h2 className="mt-8 text-sm font-bold tracking-wide text-panel-tostado uppercase">Bancos y cuentas</h2>
      <ul className="mt-3 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {cuentas.map((cuenta) => {
          const enCuenta = resumen({ cuentaId: cuenta.id })
          return (
            <li key={cuenta.id}>
              <Link href={`/panel/tesoreria/cuenta/${cuenta.id}?${periodo}`} className="flex h-full flex-col rounded-3xl bg-white p-5 hover:ring-2 hover:ring-panel-line">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">{cuenta.nombre}</h3>
                  {!cuenta.activa ? <span className={cn(etiqueta, "bg-[#f1ede6] text-panel-muted")}>En pausa</span> : cuenta.paraCobrar ? <span className={cn(etiqueta, "bg-panel-verde text-white")}>Para cobrar</span> : null}
                </div>
                <p className="font-display mt-2 text-3xl tracking-tight tabular-nums">{pesos(enCuenta.final)}</p>
                <p className="text-xs text-panel-muted">{cuenta.alias ? `Alias: ${cuenta.alias}` : "sin alias cargado"}</p>
                {cuenta.activa ? (
                  <p className="mt-3 text-sm tabular-nums">
                    <span className="text-[#1c6b35]">+ {pesos(enCuenta.ingresos)}</span> · <span className="text-[#b3261e]">− {pesos(enCuenta.egresos)}</span>
                  </p>
                ) : (
                  <p className="mt-3 text-sm text-panel-muted">No se usa. Se activa en Tesorería → Configurar.</p>
                )}
                <span className="mt-4 text-sm font-semibold text-panel-tostado">Ver ›</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

function Cifra({ termino, valor }: { termino: string; valor: number }) {
  return (
    <div className="rounded-3xl bg-white px-5 py-4">
      <dt className="text-xs font-bold tracking-wide text-panel-muted uppercase">{termino}</dt>
      <dd className={cn("font-display mt-1 text-3xl tracking-tight tabular-nums", valor < 0 && "text-[#b3261e]")}>{pesos(valor)}</dd>
    </div>
  )
}
