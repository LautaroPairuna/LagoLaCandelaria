"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { accion, ErrorHumano, exigir, type Resultado } from "@/lib/errores"
import { registrarActividad } from "@/lib/panel/actividad"
import { cuentaDeCobro, exigirCajaActiva } from "@/lib/panel/cuenta-de-cobro"
import { nombreDeSeccion, type Seccion } from "@/lib/panel/libro-caja"
import type { PanelId } from "@/lib/panel/roles"
import { permisoParaAccion } from "@/lib/panel/sesion"
import { nombreDeTipo, permisosParaAnular } from "@/lib/panel/tesoreria"
import { aFechaDb, deFechaDb, esFechaIso, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { pesos } from "@/lib/predio/tarifas"
import { db } from "@/lib/prisma"

const nuevoMovimiento = z.object({
  // Los ingresos entran solo por el cobro de una reserva.
  tipo: z.enum(["EGRESO", "TRANSFERENCIA"], "Elegí si es un egreso o un pase entre cajones."),
  cajon: z.enum(["EFECTIVO", "BANCO"], "Elegí el cajón."),
  fecha: z.string(),
  concepto: z.string().trim().min(2, "Contá de qué es: «Combustible», «Retiro», «Depósito en el banco».").max(160, "Es muy largo: dejalo en 160 letras o menos."),
  monto: z.number("Escribí el monto en pesos, sin puntos.").int("Escribí el monto en pesos, sin centavos.").positive("El monto tiene que ser mayor a cero.").max(500_000_000, "Ese monto es demasiado grande. Revisalo."),
  seccion: z.enum(["predio", "reservas", "restaurante", "bar"]).default("predio"),
})

const motivo = z.string().trim().min(3, "Contá por qué lo anulás: «Lo cargué dos veces», «Era de otra caja».").max(160, "El motivo es muy largo: hasta 160 letras.")

// Cada caja la maneja su panel (y la Caja, que ve todas); la del predio, solo la Caja.
const panelesDeSeccion: Record<Seccion, PanelId[]> = { predio: ["caja"], reservas: ["caja", "puerta"], restaurante: ["caja", "restaurante"], bar: ["caja", "bar"] }

function describir(movimiento: { tipo: keyof typeof nombreDeTipo; cuentaId: number | null; destinoCuentaId: number | null; monto: number; detalle: string }) {
  const medio = (cuentaId: number | null) => (cuentaId === null ? "efectivo" : "banco")
  const monto = pesos(movimiento.monto)
  if (movimiento.tipo === "TRANSFERENCIA") return `pase de ${monto} de ${medio(movimiento.cuentaId)} a ${medio(movimiento.destinoCuentaId)}: ${movimiento.detalle}`
  return `${nombreDeTipo[movimiento.tipo].toLowerCase()} de ${monto} en ${medio(movimiento.cuentaId)}: ${movimiento.detalle}`
}

/// Carga un egreso o un pase entre el efectivo y el banco de la misma caja. El banco es
/// la cuenta para cobrar. (La carga con rubro, concepto y cualquier lugar llega con la
/// pantalla nueva de Tesorería.)
export async function cargarMovimiento(pedido: z.input<typeof nuevoMovimiento>): Promise<Resultado<{ id: number }>> {
  return accion("cargarMovimiento", async () => {
    const datos = nuevoMovimiento.parse(pedido)
    const sesion = await permisoParaAccion(...panelesDeSeccion[datos.seccion])
    const hoy = hoyEnElPredio()
    exigir(esFechaIso(datos.fecha) && datos.fecha <= hoy && datos.fecha >= sumarDiasIso(hoy, -400), "Elegí una fecha de hoy o anterior, dentro del último año.")
    const quien = sesion.user.name.slice(0, 80)
    const id = await db().$transaction(async (tx) => {
      await exigirCajaActiva(tx, datos.seccion, "cargar movimientos")
      const banco = await cuentaDeCobro(tx, "TRANSFERENCIA")
      if (banco === null && (datos.cajon === "BANCO" || datos.tipo === "TRANSFERENCIA")) throw new ErrorHumano("No hay ninguna cuenta de banco activa. Activá una en Tesorería → Configurar.")
      const cuentaId = datos.cajon === "BANCO" ? banco : null
      const destinoCuentaId = datos.tipo === "TRANSFERENCIA" ? (datos.cajon === "BANCO" ? null : banco) : null
      const movimiento = {
        tipo: datos.tipo,
        fecha: aFechaDb(datos.fecha),
        seccion: datos.seccion,
        cuentaId,
        destinoSeccion: datos.tipo === "TRANSFERENCIA" ? datos.seccion : null,
        destinoCuentaId,
        detalle: datos.concepto,
        monto: datos.monto,
        registradoPor: quien,
      }
      const creado = await tx.movimientoCaja.create({ data: movimiento, select: { id: true } })
      await registrarActividad(tx, { usuario: quien, userId: sesion.user.id, seccion: "caja", accion: "movimiento", detalle: `Cargó un ${describir(movimiento)} (caja de ${nombreDeSeccion[datos.seccion].toLowerCase()})`, monto: datos.monto })
      return creado.id
    })
    revalidatePath("/panel", "layout")
    return { ok: true, id }
  })
}

/// Un movimiento no se borra: queda anulado, con quién, cuándo y por qué, y deja de
/// sumar en los saldos.
export async function anularMovimiento(pedido: { id: number; motivo: string }): Promise<Resultado<{ id: number }>> {
  return accion("anularMovimiento", async () => {
    const id = z.number().int().positive().parse(pedido.id)
    const porQue = motivo.parse(pedido.motivo)
    const existente = await db().movimientoCaja.findUnique({ where: { id }, select: { tipo: true, seccion: true, destinoSeccion: true } })
    if (!existente) throw new ErrorHumano("Ese movimiento no existe. Actualizá la página.")
    // Cada punta de una transferencia pide el permiso de su caja; los socios, Tesorería.
    let sesion = null
    for (const paneles of permisosParaAnular(existente)) sesion = await permisoParaAccion(...paneles)
    if (!sesion) throw new ErrorHumano("No tenés permiso para anular este movimiento.")
    const quien = sesion.user.name.slice(0, 80)
    await db().$transaction(async (tx) => {
      await exigirCajaActiva(tx, [existente.seccion, existente.destinoSeccion ?? existente.seccion], "anular movimientos")
      // Solo se anula si nadie lo anuló en el medio.
      const { count } = await tx.movimientoCaja.updateMany({ where: { id, anuladoEn: null }, data: { anuladoEn: new Date(), anuladoPor: quien, motivoAnulacion: porQue } })
      if (count === 0) throw new ErrorHumano("Ese movimiento ya estaba anulado. Te mostramos cómo quedó.")
      const movimiento = await tx.movimientoCaja.findUniqueOrThrow({ where: { id } })
      await registrarActividad(tx, {
        usuario: quien,
        userId: sesion.user.id,
        seccion: "caja",
        accion: "movimiento anulado",
        detalle: `Anuló un ${describir(movimiento)} (del ${deFechaDb(movimiento.fecha).split("-").reverse().join("/")}). Motivo: ${porQue}`.slice(0, 255),
        monto: movimiento.monto,
      })
    })
    revalidatePath("/panel", "layout")
    return { ok: true, id }
  })
}
