import { CalendarCheck, CircleCheck, MessageCircle, Ticket, TriangleAlert, Wrench, type LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"

import { modulosQueConfirman } from "@/lib/panel/confirmaciones"
import { fechaLargaPanel } from "@/lib/panel/formato"
import { llegadasPorPropuesta } from "@/lib/panel/hoy"
import { DIAS_DE_AVISO, estadoDeVencimiento } from "@/lib/panel/mantenimiento"
import { llegadasDelDia } from "@/lib/panel/puerta"
import { puedeVer } from "@/lib/panel/roles"
import { exigirPanel } from "@/lib/panel/sesion"
import { cobradoDelDia, ocupacionDelDia } from "@/lib/panel/tablero"
import { aFechaDb, deFechaDb, horaEnElPredio, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { pesos } from "@/lib/predio/tarifas"
import { db } from "@/lib/prisma"
import { cn } from "cn"

export const metadata: Metadata = { title: "Hoy" }

type Pendiente = { id: string; icono: LucideIcon; urgente?: boolean; texto: ReactNode; boton: string; href: string }

const numero = new Intl.NumberFormat("es-AR")
const nada = Promise.resolve(0)
const plural = (cantidad: number, uno: string, varios: string) => `${numero.format(cantidad)} ${cantidad === 1 ? uno : varios}`
const tarjeta = "rounded-3xl bg-white p-5 shadow-[0_8px_28px_rgba(58,42,24,0.06)] md:p-6"

function saludo() {
  const hora = horaEnElPredio()
  return hora < 13 ? "Buen día" : hora < 20 ? "Buenas tardes" : "Buenas noches"
}

/// Lo primero que se ve al entrar: lo que hay para hacer y quién llega hoy. Cada
/// pendiente aparece solo si la persona puede entrar adonde se resuelve.
export default async function Hoy() {
  const sesion = await exigirPanel("hoy")
  const rol = sesion.user.role
  const hoy = hoyEnElPredio()
  const manana = sumarDiasIso(hoy, 1)
  const verReservas = puedeVer(rol, "reservas")
  const verClientes = puedeVer(rol, "clientes")
  const verMantenimiento = puedeVer(rol, "mantenimiento")
  const verLlegadas = puedeVer(rol, "puerta")
  const verCaja = puedeVer(rol, "caja")
  const verOcupacion = puedeVer(rol, "ocupacion")

  const aConfirmarDonde = { estado: "PENDIENTE", hasta: { gte: aFechaDb(hoy) } } as const
  const [aConfirmar, proximaAConfirmar, sinRespuesta, ticketsSinEnviar, vencimientos, tareasUrgentes, llegadas, cobrado, ocupacion] = await Promise.all([
    verReservas ? db().reserva.count({ where: aConfirmarDonde }) : nada,
    verReservas ? db().reserva.findFirst({ where: aConfirmarDonde, orderBy: { desde: "asc" }, select: { desde: true } }) : Promise.resolve(null),
    verClientes ? db().reserva.count({ where: { desde: aFechaDb(manana), modulo: { in: modulosQueConfirman }, estado: { not: "CANCELADA" }, confirmacion: null } }) : nada,
    verClientes ? db().reserva.count({ where: { desde: aFechaDb(manana), estado: "CONFIRMADA", ticketEnviadoEn: null } }) : nada,
    verMantenimiento ? db().vencimiento.findMany({ where: { vence: { lte: aFechaDb(sumarDiasIso(hoy, DIAS_DE_AVISO)) } }, orderBy: { vence: "asc" } }) : Promise.resolve([]),
    verMantenimiento ? db().tareaDeMantenimiento.count({ where: { prioridad: "ALTA", estado: { not: "HECHO" } } }) : nada,
    verLlegadas ? llegadasDelDia(hoy) : Promise.resolve([]),
    verCaja ? cobradoDelDia(hoy) : Promise.resolve(null),
    verOcupacion ? ocupacionDelDia(hoy) : Promise.resolve(null),
  ])

  // Puerta muestra un día: se abre en el de la próxima reserva a confirmar, ya filtrado.
  const diaAConfirmar = proximaAConfirmar ? [deFechaDb(proximaAConfirmar.desde), hoy].sort().at(-1)! : hoy
  const pendientes: Pendiente[] = [
    ...(aConfirmar
      ? [
          {
            id: "confirmar",
            icono: CalendarCheck,
            texto: (
              <>
                <strong className="font-semibold">{plural(aConfirmar, "reserva a confirmar", "reservas a confirmar")}</strong>
                {aConfirmar > 1 ? <span className="block text-sm text-panel-muted">La próxima, {fechaLargaPanel(diaAConfirmar).toLowerCase()}</span> : null}
              </>
            ),
            boton: "Confirmar",
            href: `/panel/puerta?fecha=${diaAConfirmar}&estado=a-confirmar`,
          },
        ]
      : []),
    ...(sinRespuesta
      ? [
          {
            id: "respuesta",
            icono: MessageCircle,
            texto: (
              <>
                <strong className="font-semibold">{plural(sinRespuesta, "reserva de mañana sin confirmar", "reservas de mañana sin confirmar")}</strong>
                <span className="block text-sm text-panel-muted">Por WhatsApp</span>
              </>
            ),
            boton: "Confirmar",
            href: "/panel/clientes",
          },
        ]
      : []),
    ...(ticketsSinEnviar
      ? [
          {
            id: "tickets",
            icono: Ticket,
            texto: (
              <>
                <strong className="font-semibold">{plural(ticketsSinEnviar, "ticket con QR sin enviar", "tickets con QR sin enviar")}</strong>
                <span className="block text-sm text-panel-muted">Para mañana</span>
              </>
            ),
            boton: "Enviar",
            href: "/panel/clientes/tickets",
          },
        ]
      : []),
    ...vencimientos.map((vencimiento) => ({
      id: `vence-${vencimiento.id}`,
      icono: TriangleAlert,
      urgente: true,
      texto: (
        <>
          <strong className="font-semibold">{vencimiento.nombre}</strong>
          <span className="block text-sm text-panel-muted">Mantenimiento · {estadoDeVencimiento(deFechaDb(vencimiento.vence), hoy).texto.toLowerCase()}</span>
        </>
      ),
      boton: "Ver",
      href: "/panel/mantenimiento",
    })),
    ...(tareasUrgentes
      ? [
          {
            id: "tareas",
            icono: Wrench,
            texto: (
              <>
                <strong className="font-semibold">{plural(tareasUrgentes, "tarea de prioridad alta", "tareas de prioridad alta")}</strong>
                <span className="block text-sm text-panel-muted">Mantenimiento · sin terminar</span>
              </>
            ),
            boton: "Ver",
            href: "/panel/mantenimiento",
          },
        ]
      : []),
  ]
  const resumen = llegadasPorPropuesta(llegadas)

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <p className="text-xs font-bold tracking-[0.14em] text-panel-tostado uppercase">{fechaLargaPanel(hoy)}</p>
      <h1 className="font-display mt-1 text-3xl tracking-tight md:text-4xl">
        {saludo()}, {sesion.user.name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-sm text-panel-muted">Esto es lo que hay para hacer hoy.</p>

      {cobrado || ocupacion ? (
        <section aria-label="El día en números" className="mt-6 grid gap-2 md:grid-cols-2 lg:grid-cols-4">
          {cobrado ? (
            <Link href="/panel/caja" className="rounded-2xl bg-white px-4 py-3 shadow-[0_8px_28px_rgba(58,42,24,0.06)] hover:ring-1 hover:ring-panel-line">
              <span className="block text-[0.7rem] font-bold tracking-wide text-panel-muted uppercase">Cobrado hoy</span>
              <span className="block text-2xl font-semibold tabular-nums">{pesos(cobrado.EFECTIVO + cobrado.DEBITO + cobrado.TRANSFERENCIA)}</span>
              <span className="block truncate text-xs text-panel-muted">
                Efectivo {pesos(cobrado.EFECTIVO)} · Débito {pesos(cobrado.DEBITO)} · Transf. {pesos(cobrado.TRANSFERENCIA)}
              </span>
            </Link>
          ) : null}
          {ocupacion ? (
            <Link
              href="/panel/ocupacion"
              className={cn(
                "grid gap-x-8 gap-y-3 rounded-2xl bg-white px-4 py-3 shadow-[0_8px_28px_rgba(58,42,24,0.06)] hover:ring-1 hover:ring-panel-line md:col-span-2 md:grid-cols-3",
                cobrado ? "lg:col-span-3" : "lg:col-span-4",
              )}
            >
              {ocupacion.map((item) => {
                const porcentaje = item.total ? Math.round((item.ocupadas / item.total) * 100) : 0
                return (
                  <span key={item.nombre} className="block self-center">
                    <span className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-semibold">{item.nombre}</span>
                      <span className="text-panel-muted tabular-nums">
                        {item.ocupadas} de {item.total} · <strong className="text-panel-ink">{porcentaje} %</strong>
                      </span>
                    </span>
                    <span
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-panel-claro"
                      role="meter"
                      aria-valuemin={0}
                      aria-valuemax={item.total}
                      aria-valuenow={item.ocupadas}
                      aria-label={`Ocupación de ${item.nombre.toLowerCase()}`}
                    >
                      <span className="block h-full rounded-full bg-panel-tostado" style={{ width: `${porcentaje}%` }} />
                    </span>
                  </span>
                )
              })}
            </Link>
          ) : null}
        </section>
      ) : null}

      <div className={cn("mt-6 grid items-start gap-6", verLlegadas && "xl:grid-cols-2")}>
        <section aria-labelledby="pendientes" className={tarjeta}>
          <div className="flex items-center gap-2">
            <h2 id="pendientes" className="font-display text-xl tracking-tight">
              Pendientes
            </h2>
            {pendientes.length ? <span className="rounded-full bg-panel-claro px-2 py-0.5 text-xs font-bold text-panel-tostado tabular-nums">{pendientes.length}</span> : null}
          </div>
          {pendientes.length === 0 ? (
            <p className="mt-4 flex items-center gap-3 rounded-2xl bg-panel px-4 py-4 text-panel-muted">
              <CircleCheck className="size-5 text-panel-verde" aria-hidden />
              No hay nada pendiente. Todo al día.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {pendientes.map((pendiente) => {
                const Icono = pendiente.icono
                return (
                  <li key={pendiente.id} className="flex items-center gap-4 rounded-2xl border border-panel-line px-4 py-3">
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", pendiente.urgente ? "bg-[#fbe9e7] text-[#b3261e]" : "bg-panel text-panel-tostado")}>
                      <Icono className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">{pendiente.texto}</span>
                    <Link
                      href={pendiente.href}
                      className="inline-flex h-9 shrink-0 items-center rounded-full border border-panel-line px-4 text-sm font-semibold hover:border-panel-naranja hover:bg-panel-naranja hover:text-white"
                    >
                      {pendiente.boton}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {verLlegadas ? (
          <section aria-labelledby="llegan-hoy" className={tarjeta}>
            <h2 id="llegan-hoy" className="font-display text-xl tracking-tight">
              Llegan hoy
            </h2>
            <div className="mt-4 flex items-end justify-between gap-4 rounded-2xl bg-panel px-4 py-3">
              <p>
                <span className="font-display text-4xl tabular-nums">{numero.format(resumen.total.llegaron)}</span>
                <span className="text-panel-muted"> de {numero.format(resumen.total.vienen)} personas ya llegaron</span>
              </p>
              <Link href={`/panel/puerta?fecha=${hoy}`} className="shrink-0 text-sm font-semibold text-panel-tostado underline-offset-4 hover:underline">
                Abrir Puerta
              </Link>
            </div>
            <ul className="mt-4 space-y-4">
              {resumen.filas.map((fila) => (
                <Avance key={fila.id} nombre={fila.nombre} vienen={fila.vienen} llegaron={fila.llegaron} href={`/panel/puerta?fecha=${hoy}`} />
              ))}
            </ul>
            {puedeVer(rol, "restaurante") ? (
              <ul className="mt-4 border-t border-panel-line pt-4">
                <Avance nombre="Restaurante" detalle="Aparte del total" vienen={resumen.restaurante.vienen} llegaron={resumen.restaurante.llegaron} href="/panel/restaurante" />
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  )
}

function Avance({ nombre, detalle, vienen, llegaron, href }: { nombre: string; detalle?: string; vienen: number; llegaron: number; href: string }) {
  const porcentaje = vienen ? Math.min(100, Math.round((llegaron / vienen) * 100)) : 0
  return (
    <li>
      <Link href={href} className="group block">
        <span className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold group-hover:underline group-hover:underline-offset-4">
            {nombre}
            {detalle ? <span className="ml-2 text-xs font-normal text-panel-muted">{detalle}</span> : null}
          </span>
          <span className="text-panel-muted tabular-nums">
            <strong className="text-panel-ink">{numero.format(llegaron)}</strong> de {numero.format(vienen)}
          </span>
        </span>
        <span
          className="mt-1.5 block h-2 overflow-hidden rounded-full bg-panel-claro"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={vienen}
          aria-valuenow={llegaron}
          aria-label={`Llegaron a ${nombre}`}
        >
          <span className="block h-full rounded-full bg-panel-verde" style={{ width: `${porcentaje}%` }} />
        </span>
      </Link>
    </li>
  )
}
