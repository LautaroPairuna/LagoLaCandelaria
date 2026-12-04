import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { fechaLargaPanel, nombreDelMes } from "@/lib/panel/formato"
import { bandaDeOcupacion, ocupacionPorDia, porcentaje, textoDelPorcentaje, type DiaOcupado } from "@/lib/panel/ocupacion"
import { esMes, lineas, reservasDelMes, sumarMes } from "@/lib/panel/reservas"
import { exigirPanel } from "@/lib/panel/sesion"
import { estadoDelDia, mapaDeEspeciales, type TipoDia } from "@/lib/predio/calendario"
import { aFechaDb, deFechaDb, diaDeLaSemana, fechasEntre, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { AFORO_DEL_PREDIO } from "@/lib/predio/inventario"
import { db } from "@/lib/prisma"
import { cn } from "cn"

export const metadata: Metadata = { title: "Ocupación" }

const diasDeLaSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
const numero = new Intl.NumberFormat("es-AR")

const colorDeBanda = {
  baja: "bg-[#d9efdc] hover:bg-[#cbe8cf]",
  media: "bg-[#fde4b8] hover:bg-[#fbd99c]",
  alta: "bg-[#fbd3d3] hover:bg-[#f8c2c2]",
} as const

function enlace(mes: string, dia?: string) {
  const params = new URLSearchParams({ mes })
  if (dia) params.set("dia", dia)
  return `/panel/ocupacion?${params}`
}

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

export default async function PanelOcupacion({ searchParams }: PageProps<"/panel/ocupacion">) {
  await exigirPanel("ocupacion")
  const params = await searchParams
  const hoy = hoyEnElPredio()
  const mesPedido = primero(params.mes)
  const mes = esMes(mesPedido) ? mesPedido : hoy.slice(0, 7)
  const diaPedido = primero(params.dia)
  const dia = diaPedido?.startsWith(mes) && /^\d{4}-\d{2}-\d{2}$/.test(diaPedido) ? diaPedido : hoy.startsWith(mes) ? hoy : `${mes}-01`

  const inicio = `${mes}-01`
  const fin = sumarDiasIso(`${sumarMes(mes, 1)}-01`, -1)
  const [reservas, especiales] = await Promise.all([
    reservasDelMes(mes),
    db().diaEspecial.findMany({ where: { fecha: { gte: aFechaDb(inicio), lte: aFechaDb(fin) } } }),
  ])
  const mapa = mapaDeEspeciales(especiales.map((item) => ({ fecha: deFechaDb(item.fecha), tipo: item.tipo as TipoDia, motivo: item.motivo })))
  const ocupacion = ocupacionPorDia(reservas, inicio, fin)
  const desplazamiento = (diaDeLaSemana(inicio) + 6) % 7
  const anterior = sumarMes(mes, -1)
  const siguiente = sumarMes(mes, 1)

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">
        Ocupación<span className="hidden sm:inline"> · {nombreDelMes(mes)}</span>
      </h1>
      <p className="mt-1 text-sm text-panel-muted">Capacidad del predio: {numero.format(AFORO_DEL_PREDIO)} personas por día</p>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Calendario de ocupación" className="rounded-3xl bg-white p-3 md:p-5">
          <nav aria-label="Cambiar de mes" className="flex flex-wrap items-center gap-2">
            <Link
              href={enlace(anterior)}
              aria-label={`Mes anterior: ${nombreDelMes(anterior)}`}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-panel-naranja px-2.5 text-sm font-semibold text-panel-tostado hover:bg-panel-claro sm:px-3"
            >
              <ChevronLeft className="size-4" aria-hidden />
              <span className="hidden sm:inline">{nombreDelMes(anterior).split(" ")[0]}</span>
            </Link>
            <p className="flex-1 px-1 text-center font-semibold sm:flex-none">{nombreDelMes(mes)}</p>
            <Link
              href={enlace(siguiente)}
              aria-label={`Mes siguiente: ${nombreDelMes(siguiente)}`}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-panel-naranja px-2.5 text-sm font-semibold text-panel-tostado hover:bg-panel-claro sm:px-3"
            >
              <span className="hidden sm:inline">{nombreDelMes(siguiente).split(" ")[0]}</span>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
            {dia !== hoy ? (
              <Link href={enlace(hoy.slice(0, 7), hoy)} className="w-full text-center text-sm font-semibold sm:ml-auto sm:w-auto text-panel-tostado underline-offset-4 hover:underline">
                Ir a hoy
              </Link>
            ) : null}
          </nav>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs font-bold text-panel-muted md:gap-2">
            {diasDeLaSemana.map((nombre) => (
              <span key={nombre}>{nombre}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 md:gap-2">
            {Array.from({ length: desplazamiento }, (_, indice) => (
              <span key={`vacio-${indice}`} aria-hidden />
            ))}
            {fechasEntre(inicio, fin).map((fecha) => (
              <Dia key={fecha} fecha={fecha} hoy={hoy} elegido={fecha === dia} cerrado={!estadoDelDia(fecha, mapa).abierto} ocupado={ocupacion.get(fecha)} href={enlace(mes, fecha)} />
            ))}
          </div>

          <ul aria-label="Referencias" className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
            <li className={cn("rounded-full px-3 py-1", colorDeBanda.baja)}>menos de 50 %</li>
            <li className={cn("rounded-full px-3 py-1", colorDeBanda.media)}>50 a 75 %</li>
            <li className={cn("rounded-full px-3 py-1", colorDeBanda.alta)}>más de 75 %</li>
            <li className="rounded-full bg-panel px-3 py-1 text-panel-muted">cerrado</li>
            <li className="flex items-center gap-1.5 px-1 text-panel-muted">
              <span className="size-2 rounded-full bg-[#b3261e]" aria-hidden /> con reservas a confirmar
            </li>
          </ul>
        </section>

        <ResumenDelDia dia={dia} ocupado={ocupacion.get(dia)} cerrado={!estadoDelDia(dia, mapa).abierto} />
      </div>
    </main>
  )
}

function Dia({ fecha, hoy, elegido, cerrado, ocupado, href }: { fecha: string; hoy: string; elegido: boolean; cerrado: boolean; ocupado?: DiaOcupado; href: string }) {
  const valor = ocupado ? porcentaje(ocupado.personas, AFORO_DEL_PREDIO) : 0
  const detalle = ocupado ? `: ${numero.format(ocupado.personas)} personas, ${textoDelPorcentaje(ocupado.personas, AFORO_DEL_PREDIO)}${ocupado.pendientes ? `, ${ocupado.pendientes} a confirmar` : ""}` : cerrado ? ", cerrado" : ", sin reservas"
  return (
    <Link
      href={href}
      scroll={false}
      aria-label={`${fechaLargaPanel(fecha)}${detalle}`}
      aria-current={elegido ? "date" : undefined}
      className={cn(
        "flex min-h-14 flex-col rounded-xl p-1.5 text-left text-xs md:min-h-24 md:p-2.5 md:text-sm",
        ocupado ? colorDeBanda[bandaDeOcupacion(valor)] : cerrado ? "bg-panel text-panel-muted" : "border border-panel-line bg-white hover:border-panel-muted",
        elegido && "ring-2 ring-panel-verde",
      )}
    >
      <span className="flex items-center justify-between gap-1">
        <span className={cn("font-bold md:text-lg", fecha === hoy && "text-panel-tostado underline decoration-2 underline-offset-4")}>{Number(fecha.slice(8))}</span>
        {ocupado?.pendientes ? <span className="size-2 shrink-0 rounded-full bg-[#b3261e]" aria-hidden /> : null}
      </span>
      {ocupado ? (
        <>
          <span className="hidden md:block">{numero.format(ocupado.personas)} pers.</span>
          <span className="text-[0.7rem] text-panel-ink/60">{textoDelPorcentaje(ocupado.personas, AFORO_DEL_PREDIO)}</span>
        </>
      ) : cerrado ? (
        <span className="hidden text-[0.7rem] md:block">cerrado</span>
      ) : null}
    </Link>
  )
}

function ResumenDelDia({ dia, ocupado, cerrado }: { dia: string; ocupado?: DiaOcupado; cerrado: boolean }) {
  const fila = "flex items-baseline justify-between gap-3 border-b border-panel-line py-2.5"
  return (
    <section aria-labelledby="dia-elegido" className="rounded-3xl bg-white p-5 xl:sticky xl:top-6">
      <h2 id="dia-elegido" className="font-display text-2xl tracking-tight">
        {fechaLargaPanel(dia)}
      </h2>
      {cerrado && !ocupado ? <p className="mt-1 text-sm text-panel-muted">El predio está cerrado este día.</p> : null}
      <dl className="mt-3">
        <div className={fila}>
          <dt>Ocupación</dt>
          <dd className="font-display text-3xl tracking-tight">{textoDelPorcentaje(ocupado?.personas ?? 0, AFORO_DEL_PREDIO)}</dd>
        </div>
        <div className={fila}>
          <dt>Personas</dt>
          <dd className="font-semibold tabular-nums">
            {numero.format(ocupado?.personas ?? 0)} de {numero.format(AFORO_DEL_PREDIO)}
          </dd>
        </div>
      </dl>
      <h3 className="mt-5 text-sm font-bold text-panel-tostado">Por propuesta</h3>
      <dl>
        {lineas.map((linea) => (
          <div key={linea.id} className={fila}>
            <dt>{linea.nombre}</dt>
            <dd className="font-semibold tabular-nums">{numero.format(ocupado?.personasPorLinea[linea.id] ?? 0)}</dd>
          </div>
        ))}
        <div className={fila}>
          <dt className="text-panel-muted">Reservas a confirmar</dt>
          <dd className={cn("font-semibold tabular-nums", ocupado?.pendientes ? "text-[#b3261e]" : "text-panel-muted")}>
            {ocupado?.pendientes ? (
              <Link href={`/panel/puerta?fecha=${dia}&estado=a-confirmar`} className="underline underline-offset-4">
                {ocupado.pendientes}
              </Link>
            ) : (
              0
            )}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={`/panel/lugares?fecha=${dia}`} className="inline-flex h-10 items-center rounded-full bg-panel-naranja px-4 text-sm font-bold text-white hover:bg-panel-tostado">
          Ver los lugares de este día
        </Link>
        <Link href={`/panel/puerta?fecha=${dia}`} className="inline-flex h-10 items-center rounded-full border border-panel-line px-4 text-sm font-semibold hover:border-panel-muted">
          Ver las reservas
        </Link>
      </div>
    </section>
  )
}
