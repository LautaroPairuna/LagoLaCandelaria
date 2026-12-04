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
import { aFechaDb, deFechaDb, horaEnElPredio, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"
import { cn } from "cn"

export const metadata: Metadata = { title: "Hoy" }

type Pendiente = { id: string; texto: ReactNode; boton: string; href: string }

const numero = new Intl.NumberFormat("es-AR")
const nada = Promise.resolve(0)
const plural = (cantidad: number, uno: string, varios: string) => `${numero.format(cantidad)} ${cantidad === 1 ? uno : varios}`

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

  const aConfirmarDonde = { estado: "PENDIENTE", hasta: { gte: aFechaDb(hoy) } } as const
  const [aConfirmar, proximaAConfirmar, sinRespuesta, ticketsSinEnviar, vencimientos, tareasUrgentes, llegadas] = await Promise.all([
    verReservas ? db().reserva.count({ where: aConfirmarDonde }) : nada,
    verReservas ? db().reserva.findFirst({ where: aConfirmarDonde, orderBy: { desde: "asc" }, select: { desde: true } }) : Promise.resolve(null),
    verClientes ? db().reserva.count({ where: { desde: aFechaDb(manana), modulo: { in: modulosQueConfirman }, estado: { not: "CANCELADA" }, confirmacion: null } }) : nada,
    verClientes ? db().reserva.count({ where: { desde: aFechaDb(manana), estado: "CONFIRMADA", ticketEnviadoEn: null } }) : nada,
    verMantenimiento ? db().vencimiento.findMany({ where: { vence: { lte: aFechaDb(sumarDiasIso(hoy, DIAS_DE_AVISO)) } }, orderBy: { vence: "asc" } }) : Promise.resolve([]),
    verMantenimiento ? db().tareaDeMantenimiento.count({ where: { prioridad: "ALTA", estado: { not: "HECHO" } } }) : nada,
    verLlegadas ? llegadasDelDia(hoy) : Promise.resolve([]),
  ])

  // Puerta muestra un día: se abre en el de la próxima reserva a confirmar, ya filtrado.
  const diaAConfirmar = proximaAConfirmar ? [deFechaDb(proximaAConfirmar.desde), hoy].sort().at(-1)! : hoy
  const pendientes: Pendiente[] = [
    ...(aConfirmar
      ? [
          {
            id: "confirmar",
            texto: (
              <>
                <strong>{plural(aConfirmar, "reserva a confirmar", "reservas a confirmar")}</strong>
                {aConfirmar > 1 ? <span className="text-panel-muted"> · la próxima, {fechaLargaPanel(diaAConfirmar).toLowerCase()}</span> : null}
              </>
            ),
            boton: "Confirmar",
            href: `/panel/puerta?fecha=${diaAConfirmar}&estado=a-confirmar`,
          },
        ]
      : []),
    ...(sinRespuesta ? [{ id: "respuesta", texto: <>{plural(sinRespuesta, "reserva de mañana sin confirmar", "reservas de mañana sin confirmar")} por WhatsApp</>, boton: "Confirmar", href: "/panel/clientes" }] : []),
    ...(ticketsSinEnviar ? [{ id: "tickets", texto: <>{plural(ticketsSinEnviar, "ticket con QR sin enviar", "tickets con QR sin enviar")} para mañana</>, boton: "Enviar", href: "/panel/clientes/tickets" }] : []),
    ...vencimientos.map((vencimiento) => {
      const estado = estadoDeVencimiento(deFechaDb(vencimiento.vence), hoy)
      return {
        id: `vence-${vencimiento.id}`,
        texto: (
          <>
            Mantenimiento: <span className="font-semibold text-[#b3261e]">{vencimiento.nombre}</span> · {estado.texto.toLowerCase()}
          </>
        ),
        boton: "Ver",
        href: "/panel/mantenimiento",
      }
    }),
    ...(tareasUrgentes ? [{ id: "tareas", texto: <>Mantenimiento: {plural(tareasUrgentes, "tarea de prioridad alta", "tareas de prioridad alta")} sin terminar</>, boton: "Ver", href: "/panel/mantenimiento" }] : []),
  ]
  const resumen = llegadasPorPropuesta(llegadas)

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Hoy · {fechaLargaPanel(hoy)}</h1>
      <p className="mt-1 text-sm text-panel-muted">
        {saludo()}, {sesion.user.name.split(" ")[0]}. Esto es lo que hay para hacer.
      </p>

      <div className={cn("mt-6 grid items-start gap-6", verLlegadas && "xl:grid-cols-2")}>
        <section aria-labelledby="pendientes" className="rounded-3xl bg-white p-5 md:p-6">
          <h2 id="pendientes" className="text-sm font-bold tracking-wide text-panel-tostado uppercase">
            Pendientes
          </h2>
          {pendientes.length === 0 ? (
            <p className="mt-4 text-panel-muted">No hay nada pendiente. Todo al día.</p>
          ) : (
            <ul className="mt-2 divide-y divide-panel-line">
              {pendientes.map((pendiente) => (
                <li key={pendiente.id} className="flex items-center justify-between gap-4 py-3">
                  <span>{pendiente.texto}</span>
                  <Link href={pendiente.href} className="inline-flex h-9 shrink-0 items-center rounded-full bg-panel-naranja px-4 text-sm font-bold text-white hover:bg-panel-tostado">
                    {pendiente.boton}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {verLlegadas ? (
          <section aria-labelledby="llegan-hoy" className="rounded-3xl bg-white p-5 md:p-6">
            <h2 id="llegan-hoy" className="text-sm font-bold tracking-wide text-panel-tostado uppercase">
              Llegan hoy
            </h2>
            <table className="mt-2 w-full">
              <thead>
                <tr className="border-b border-panel-line text-xs text-panel-muted">
                  <th scope="col" className="py-2 text-left font-semibold">
                    Propuesta
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Vienen
                  </th>
                  <th scope="col" className="py-2 pl-6 text-right font-semibold">
                    Llegaron
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-panel-line">
                {resumen.filas.map((fila) => (
                  <Fila key={fila.id} nombre={fila.nombre} vienen={fila.vienen} llegaron={fila.llegaron} href={`/panel/puerta?fecha=${hoy}`} />
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-panel-naranja font-bold">
                  <th scope="row" className="py-3 text-left">
                    Total
                  </th>
                  <td className="py-3 text-right tabular-nums">{numero.format(resumen.total.vienen)}</td>
                  <td className="py-3 pl-6 text-right text-[#1c6b35] tabular-nums">{numero.format(resumen.total.llegaron)}</td>
                </tr>
                {puedeVer(rol, "restaurante") ? <Fila nombre="Restaurante" vienen={resumen.restaurante.vienen} llegaron={resumen.restaurante.llegaron} href="/panel/restaurante" /> : null}
              </tfoot>
            </table>
            <p className="mt-3 text-xs text-panel-muted">Tocá una propuesta para abrir Puerta en el día de hoy.</p>
          </section>
        ) : null}
      </div>
    </main>
  )
}

function Fila({ nombre, vienen, llegaron, href }: { nombre: string; vienen: number; llegaron: number; href: string }) {
  return (
    <tr>
      <th scope="row" className="py-3 text-left font-normal">
        <Link href={href} className="underline-offset-4 hover:underline">
          {nombre}
        </Link>
      </th>
      <td className="py-3 text-right tabular-nums">{numero.format(vienen)}</td>
      <td className="py-3 pl-6 text-right font-semibold text-[#1c6b35] tabular-nums">{numero.format(llegaron)}</td>
    </tr>
  )
}
