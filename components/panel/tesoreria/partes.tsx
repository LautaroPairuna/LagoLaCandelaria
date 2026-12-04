import Link from "next/link"

import { AnularMovimiento } from "@/components/panel/caja/anular-movimiento"
import { fechaCorta } from "@/components/panel/caja/partes"
import { nombreDelMedio, type CuentaDeTesoreria, type MovimientoDeTesoreria } from "@/lib/panel/tesoreria-datos"
import { efectoEn, nombreDeCaja, nombreDeTipo, type FiltroDeLugar, type ResumenDeLugar } from "@/lib/panel/tesoreria"
import { pesos } from "@/lib/predio/tarifas"
import { cn } from "cn"

const pestanas = [
  { id: "cajas", nombre: "Cajas y bancos", href: "/panel/tesoreria" },
  { id: "movimientos", nombre: "Movimientos", href: "/panel/tesoreria/movimientos" },
  { id: "configurar", nombre: "Configurar", href: "/panel/tesoreria/configurar" },
] as const

export function PestanasDeTesoreria({ activa, desde, hasta }: { activa: (typeof pestanas)[number]["id"] | null; desde?: string; hasta?: string }) {
  const periodo = desde && hasta ? `?${new URLSearchParams({ desde, hasta })}` : ""
  return (
    <nav aria-label="Tesorería" className="mt-4 flex gap-1 overflow-x-auto rounded-full bg-white p-1 md:inline-flex">
      {pestanas.map((pestana) => (
        <Link
          key={pestana.id}
          href={pestana.id === "configurar" ? pestana.href : `${pestana.href}${periodo}`}
          aria-current={pestana.id === activa ? "page" : undefined}
          className={cn("shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap", pestana.id === activa ? "bg-panel-verde text-white" : "hover:bg-panel")}
        >
          {pestana.nombre}
        </Link>
      ))}
    </nav>
  )
}

const hora = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" })
const dia = (fecha: Date) => fechaCorta(fecha.toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }))

/// Qué es el movimiento: de dónde a dónde (transferencia), el socio, o rubro y concepto.
export function conceptoDe(renglon: MovimientoDeTesoreria, cuentas: CuentaDeTesoreria[]) {
  if (renglon.tipo === "TRANSFERENCIA") {
    return `${nombreDeCaja(renglon.seccion)} · ${nombreDelMedio(cuentas, renglon.cuentaId)} → ${nombreDeCaja(renglon.destinoSeccion ?? renglon.seccion)} · ${nombreDelMedio(cuentas, renglon.destinoCuentaId)}`
  }
  if (renglon.socio) return renglon.socio
  if (renglon.rubro && renglon.concepto) return `${renglon.rubro} · ${renglon.concepto}`
  return "Sin clasificar"
}

/// La lista de movimientos. `lugar` es lo que se está mirando: el importe se muestra como
/// entra (+) o sale (−) de ese lugar; sin lugar, una transferencia es un pase interno.
export function TablaDeMovimientos({ renglones, cuentas, lugar = {}, conCaja = true }: { renglones: MovimientoDeTesoreria[]; cuentas: CuentaDeTesoreria[]; lugar?: FiltroDeLugar; conCaja?: boolean }) {
  if (renglones.length === 0) return <p className="rounded-3xl bg-white p-5 text-sm text-panel-muted">No hay movimientos en estas fechas.</p>
  return (
    <div className="overflow-x-auto rounded-3xl bg-white">
      <table className="w-full min-w-[56rem] text-sm">
        <thead>
          <tr className="border-b border-panel-line text-left text-xs font-bold tracking-wide text-panel-muted uppercase">
            <th className="px-4 py-3">Fecha</th>
            <th className="px-3 py-3">Tipo</th>
            <th className="px-3 py-3">Concepto</th>
            <th className="px-3 py-3">Detalle</th>
            {conCaja ? <th className="px-3 py-3">Caja</th> : null}
            <th className="px-3 py-3">Medio</th>
            <th className="px-3 py-3 text-right">Entra</th>
            <th className="px-3 py-3 text-right">Sale</th>
            <th className="px-3 py-3">Cargó</th>
            <th className="w-12 px-2 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-panel-line">
          {renglones.map((renglon) => {
            const anulado = renglon.anuladoEn !== null
            const efecto = efectoEn({ ...renglon, anuladoEn: null }, lugar)
            const paseInterno = renglon.tipo === "TRANSFERENCIA" && efecto === 0
            return (
              <tr key={renglon.clave} className={cn("align-top", anulado && "opacity-60")}>
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                  {fechaCorta(renglon.fecha)} <span className="text-panel-muted">{hora.format(renglon.hora)}</span>
                </td>
                <td className="px-3 py-3 whitespace-nowrap">{nombreDeTipo[renglon.tipo]}</td>
                <td className={cn("px-3 py-3 font-semibold", anulado && "line-through")}>
                  {conceptoDe(renglon, cuentas)}
                  {renglon.proveedor ? <span className="block text-xs font-normal text-panel-muted">{renglon.proveedor}</span> : null}
                </td>
                <td className="px-3 py-3">
                  {renglon.enlace ? (
                    <Link href={renglon.enlace} className="hover:underline">
                      {renglon.detalle}
                    </Link>
                  ) : (
                    renglon.detalle
                  )}
                  {anulado ? (
                    <span className="block text-xs font-semibold text-[#a32020]">
                      Anulado{renglon.anuladoPor ? ` por ${renglon.anuladoPor}` : ""} el {dia(renglon.anuladoEn!)} a las {hora.format(renglon.anuladoEn!)}
                      {renglon.motivoAnulacion ? `: ${renglon.motivoAnulacion}` : ""}
                    </span>
                  ) : null}
                </td>
                {conCaja ? <td className="px-3 py-3 whitespace-nowrap">{nombreDeCaja(renglon.seccion).replace("Caja ", "")}</td> : null}
                <td className="px-3 py-3 whitespace-nowrap">{renglon.tipo === "TRANSFERENCIA" ? "—" : nombreDelMedio(cuentas, renglon.cuentaId)}</td>
                {paseInterno ? (
                  <td colSpan={2} className={cn("px-3 py-3 text-right text-panel-muted tabular-nums", anulado && "line-through")}>
                    {pesos(renglon.monto)} <span className="text-xs">(pase interno)</span>
                  </td>
                ) : (
                  <>
                    <td className={cn("px-3 py-3 text-right font-semibold text-[#1c6b35] tabular-nums", anulado && "line-through")}>{efecto > 0 ? pesos(efecto) : ""}</td>
                    <td className={cn("px-3 py-3 text-right font-semibold text-[#b3261e] tabular-nums", anulado && "line-through")}>{efecto < 0 ? pesos(-efecto) : ""}</td>
                  </>
                )}
                <td className="px-3 py-3 whitespace-nowrap text-panel-muted">{renglon.registradoPor ?? ""}</td>
                <td className="px-2 py-2">
                  {renglon.origen === "movimiento" && !anulado ? <AnularMovimiento id={renglon.id} descripcion={`${nombreDeTipo[renglon.tipo]} · ${conceptoDe(renglon, cuentas)} · ${pesos(renglon.monto)}`} /> : null}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const signo = (valor: number) => `${valor > 0 ? "+ " : valor < 0 ? "− " : ""}${pesos(Math.abs(valor))}`

/// El cuadro de un lugar (efectivo o una cuenta): saldo inicial, lo que pasó y el final.
export function CuadroDeLugar({ titulo, resumen, href, elegido, pausa }: { titulo: string; resumen: ResumenDeLugar; href: string; elegido: boolean; pausa?: boolean }) {
  const filas: [string, string][] = [
    ["Saldo inicial", pesos(resumen.inicial)],
    ["Ingresos", `+ ${pesos(resumen.ingresos)}`],
    ["Egresos", `− ${pesos(resumen.egresos)}`],
    ["Socios", signo(resumen.socios)],
    ["Transferencias", signo(resumen.transferencias)],
  ]
  return (
    <Link
      href={href}
      aria-current={elegido ? "true" : undefined}
      className={cn("block rounded-3xl bg-white p-5 ring-2 ring-transparent hover:ring-panel-line", elegido && "ring-panel-verde hover:ring-panel-verde")}
    >
      <h3 className="text-xs font-bold tracking-wide text-panel-tostado uppercase">
        {titulo}
        {pausa ? " · en pausa" : ""}
      </h3>
      <dl className="mt-3 space-y-1 text-sm">
        {filas.map(([termino, valor]) => (
          <div key={termino} className="flex justify-between gap-3">
            <dt className="text-panel-muted">{termino}</dt>
            <dd className="tabular-nums">{valor}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3 border-t border-panel-line pt-2 font-semibold">
          <dt>Saldo final</dt>
          <dd className={cn("tabular-nums", resumen.final < 0 && "text-[#b3261e]")}>{pesos(resumen.final)}</dd>
        </div>
      </dl>
      {elegido ? <p className="mt-2 text-xs font-semibold text-panel-verde">▼ viendo sus movimientos</p> : null}
    </Link>
  )
}
