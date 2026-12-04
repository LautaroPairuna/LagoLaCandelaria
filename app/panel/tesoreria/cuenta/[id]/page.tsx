import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { periodoDeCaja } from "@/app/panel/caja/periodo"
import { fechaCorta, SelectorDePeriodo } from "@/components/panel/caja/partes"
import { conceptoDe, PestanasDeTesoreria, TablaDeMovimientos } from "@/components/panel/tesoreria/partes"
import { exigirPanel } from "@/lib/panel/sesion"
import { conSaldo, efectoEn, resumenDeLugar, saldoInicialDe } from "@/lib/panel/tesoreria"
import { datosDeTesoreria, ordenDeCajas } from "@/lib/panel/tesoreria-datos"
import { hoyEnElPredio } from "@/lib/predio/fechas"
import { pesos } from "@/lib/predio/tarifas"
import { cn } from "cn"

export const metadata: Metadata = { title: "Cuenta · Tesorería" }

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

/// Una cuenta: todo junto con el saldo renglón por renglón (para conciliar con el
/// extracto), o filtrado por caja.
export default async function CuentaDeTesoreria({ params, searchParams }: PageProps<"/panel/tesoreria/cuenta/[id]">) {
  await exigirPanel("tesoreria")
  const id = Number((await params).id)
  const busqueda = await searchParams
  const hoy = hoyEnElPredio()
  const { desde, hasta } = periodoDeCaja(primero(busqueda.desde), primero(busqueda.hasta), hoy)
  const { cuentas, cajas, renglones } = await datosDeTesoreria(hasta)
  const cuenta = cuentas.find((item) => item.id === id)
  if (!cuenta) notFound()

  const pedida = primero(busqueda.caja)
  const vista = ordenDeCajas.find((seccion) => seccion === pedida) ?? "junto"
  const enlace = (caja: string) => `/panel/tesoreria/cuenta/${id}?${new URLSearchParams({ desde, hasta, ...(caja === "junto" ? {} : { caja }) })}`
  const inicial = resumenDeLugar(renglones, { cuentaId: id }, desde, hasta, saldoInicialDe({ cuentaId: id }, cajas, cuentas)).inicial
  const delPeriodo = renglones.filter((renglon) => renglon.fecha >= desde)
  const filas = conSaldo(delPeriodo, id, inicial)
  const deLaCaja = vista === "junto" ? [] : delPeriodo.filter((renglon) => efectoEn({ ...renglon, anuladoEn: null }, { seccion: vista, cuentaId: id }) !== 0)

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <Link href={`/panel/tesoreria?desde=${desde}&hasta=${hasta}`} className="text-sm font-semibold text-panel-tostado underline-offset-4 hover:underline">
        ‹ Volver a Cajas y bancos
      </Link>
      <h1 className="font-display mt-2 text-3xl tracking-tight md:text-4xl">{cuenta.nombre}</h1>
      <p className="mt-1 text-sm text-panel-muted">
        {cuenta.activa ? "Todo junto, con el saldo renglón por renglón, es para conciliar con el extracto. También lo podés filtrar por lugar." : "Esta cuenta está en pausa: no aparece para cobrar."}
      </p>
      <p className="mt-1 text-sm">{cuenta.alias ? `Alias ${cuenta.alias}` : "Sin alias cargado"}</p>
      <PestanasDeTesoreria activa={null} desde={desde} hasta={hasta} />
      <SelectorDePeriodo ruta={`/panel/tesoreria/cuenta/${id}`} hoy={hoy} desde={desde} hasta={hasta} extras={vista === "junto" ? {} : { caja: vista }} />

      <nav aria-label="Ver" className="mt-6 flex flex-wrap gap-2 text-sm">
        {[{ id: "junto", nombre: "Todo junto (para conciliar)" }, ...cajas.map((caja) => ({ id: caja.seccion, nombre: caja.nombre }))].map((opcion) => (
          <Link
            key={opcion.id}
            href={enlace(opcion.id)}
            aria-current={opcion.id === vista ? "page" : undefined}
            className={cn("rounded-full border border-panel-line px-4 py-2 font-semibold", opcion.id === vista ? "border-panel-verde bg-panel-verde text-white" : "bg-white hover:border-panel-muted")}
          >
            {opcion.nombre}
          </Link>
        ))}
      </nav>

      <div className="mt-4">
        {vista === "junto" ? (
          <div className="overflow-x-auto rounded-3xl bg-white">
            <table className="w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="border-b border-panel-line text-left text-xs font-bold tracking-wide text-panel-muted uppercase">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-3 py-3">Caja</th>
                  <th className="px-3 py-3">Concepto</th>
                  <th className="px-3 py-3 text-right">Entra</th>
                  <th className="px-3 py-3 text-right">Sale</th>
                  <th className="px-3 py-3 text-right">Saldo</th>
                  <th className="px-3 py-3">Cargó</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-panel-line">
                <tr className="bg-panel/50">
                  <td colSpan={5} className="px-4 py-3 font-semibold">
                    Saldo al inicio
                  </td>
                  <td className="px-3 py-3 text-right font-semibold tabular-nums">{pesos(inicial)}</td>
                  <td />
                </tr>
                {filas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-4 text-panel-muted">
                      Sin movimientos en estas fechas.
                    </td>
                  </tr>
                ) : (
                  filas.map((fila) => (
                    <tr key={fila.clave}>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">{fechaCorta(fila.fecha)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{cajas.find((caja) => caja.seccion === (fila.efecto > 0 && fila.tipo === "TRANSFERENCIA" ? fila.destinoSeccion : fila.seccion))?.nombre.replace("Caja ", "")}</td>
                      <td className="px-3 py-3">
                        <span className="font-semibold">{conceptoDe(fila, cuentas)}</span>
                        {fila.detalle ? <span className="block text-xs text-panel-muted">{fila.detalle}</span> : null}
                      </td>
                      <td className="px-3 py-3 text-right text-[#1c6b35] tabular-nums">{fila.efecto > 0 ? pesos(fila.efecto) : ""}</td>
                      <td className="px-3 py-3 text-right text-[#b3261e] tabular-nums">{fila.efecto < 0 ? pesos(-fila.efecto) : ""}</td>
                      <td className={cn("px-3 py-3 text-right font-semibold tabular-nums", fila.saldo < 0 && "text-[#b3261e]")}>{pesos(fila.saldo)}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-panel-muted">{fila.registradoPor ?? ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <TablaDeMovimientos renglones={deLaCaja} cuentas={cuentas} lugar={{ seccion: vista, cuentaId: id }} conCaja={false} />
        )}
      </div>
    </main>
  )
}
