"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { accion, exigir, ErrorHumano, mensajes, type Resultado } from "@/lib/errores"
import { anotar, registrarActividad } from "@/lib/panel/actividad"
import { cuentaDeCobro, exigirCajaActiva } from "@/lib/panel/cuenta-de-cobro"
import { cobroPropuesto } from "@/lib/panel/libro-caja"
import { puedeVer } from "@/lib/panel/roles"
import { permisoParaAccion } from "@/lib/panel/sesion"
import { aplicar, ingresaronPorCantidad, porPersona } from "@/lib/panel/asistencia"
import { aFechaDb, deFechaDb, fechaLarga, hoyEnElPredio } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"
import { pesos } from "@/lib/predio/tarifas"
import { detalleDe } from "@/lib/reservas"

const idDeReserva = z.number().int().positive()

function refrescar() {
  revalidatePath("/panel/puerta")
  revalidatePath("/panel/restaurante")
  revalidatePath("/panel/caja", "layout")
  revalidatePath("/panel", "layout")
}

const pedidoDeAsistencia = z.object({
  reservaId: idDeReserva,
  movimiento: z.enum(["ingreso", "salida", "deshacer"]),
  // Sin personas, el movimiento es para todas las que corresponda (o la reserva entera).
  personas: z.array(z.number().int().positive()).max(200).optional(),
  // Reservas por cantidad: cuántos entran ahora. Sin cantidad, entra todo lo que falta.
  cantidad: z.object({ adultos: z.number().int().min(0).max(2000), menores: z.number().int().min(0).max(2000) }).optional(),
})

/// Registra ingresos, salidas o deshace el último paso, de algunas personas o de toda
/// la reserva. Devuelve a cuántas personas afectó.
export async function registrarAsistencia(pedido: z.input<typeof pedidoDeAsistencia>): Promise<Resultado<{ personas: number }>> {
  return accion("registrarAsistencia", async () => {
    // Puerta marca cualquier reserva; el restaurante, solo las de mesa.
    const sesion = await permisoParaAccion("puerta", "restaurante")
    const { reservaId, movimiento, personas: elegidas, cantidad } = pedidoDeAsistencia.parse(pedido)
    const soloMesas = !puedeVer(sesion.user.role, "puerta")
    const ahora = new Date()
    const quien = sesion.user.name.slice(0, 80)

    let titular = ""
    const afectadas = await db().$transaction(async (tx) => {
      const reserva = await tx.reserva.findUnique({
        where: { id: reservaId },
        select: {
          estado: true,
          modulo: true,
          codigo: true,
          institucion: true,
          cliente: { select: { nombre: true, apellido: true } },
          desde: true,
          adultos: true,
          menores: true,
          sinCargo: true,
          ingresoEn: true,
          salidaEn: true,
          adultosAdentro: true,
          menoresAdentro: true,
          personas: { select: { id: true, ingresoEn: true, salidaEn: true } },
        },
      })
      if (reserva && soloMesas && reserva.modulo !== "RESTAURANTE") throw new ErrorHumano(mensajes.sinPermiso)
      if (!reserva || reserva.estado === "CANCELADA") throw new ErrorHumano("Esta reserva se canceló, así que no se puede registrar el ingreso. Revisala en Reservas.")
      titular = `${reserva.institucion ?? `${reserva.cliente.nombre} ${reserva.cliente.apellido}`} (${reserva.codigo})`
      if (deFechaDb(reserva.desde) > hoyEnElPredio()) {
        throw new ErrorHumano(
          `Esta reserva es para el ${fechaLarga(deFechaDb(reserva.desde)).toLowerCase()}: el ingreso se marca ese día. Si llegaron hoy, primero modificá la fecha de la reserva.`,
        )
      }

      if (!porPersona(reserva)) {
        const ya = ingresaronPorCantidad(reserva)
        if (movimiento === "ingreso") {
          // Por cantidad: entran los que se indican (o todos los que faltan) y se suman a los
          // que ya estaban. Con todos adentro la reserva queda ingresada.
          if (reserva.salidaEn) return 0
          const adultos = cantidad ? cantidad.adultos : ya.adultosTotal - ya.adultos
          const menores = cantidad ? cantidad.menores : ya.menoresTotal - ya.menores
          if (adultos + menores === 0) return 0
          exigir(ya.adultos + adultos <= ya.adultosTotal, `Faltaban entrar ${ya.adultosTotal - ya.adultos} adultos: revisá la cantidad.`)
          exigir(ya.menores + menores <= ya.menoresTotal, `Faltaban entrar ${ya.menoresTotal - ya.menores} menores: revisá la cantidad.`)
          await tx.reserva.update({
            where: { id: reservaId },
            data: { ingresoEn: reserva.ingresoEn ?? ahora, ingresoPor: reserva.ingresoEn ? undefined : quien, adultosAdentro: ya.adultos + adultos, menoresAdentro: ya.menores + menores },
          })
          return adultos + menores
        }
        const cambio = aplicar(movimiento, reserva, ahora)
        if (!cambio) return 0
        await tx.reserva.update({
          where: { id: reservaId },
          data: { ...cambio, ingresoPor: cambio.ingresoEn ? undefined : null, ...(cambio.ingresoEn ? {} : { adultosAdentro: 0, menoresAdentro: 0 }) },
        })
        return ya.adultos + ya.menores
      }

      const objetivo = elegidas ? reserva.personas.filter((persona) => elegidas.includes(persona.id)) : reserva.personas
      const cambios = objetivo.flatMap((persona) => {
        const cambio = aplicar(movimiento, persona, ahora)
        return cambio ? [{ id: persona.id, ...cambio }] : []
      })
      for (const { id, ...cambio } of cambios) await tx.reservaPersona.update({ where: { id }, data: cambio })

      // La reserva guarda el primer ingreso y, cuando ya no queda nadie adentro, la salida.
      const despues = reserva.personas.map((persona) => cambios.find((cambio) => cambio.id === persona.id) ?? persona)
      const ingresos = despues.flatMap((persona) => (persona.ingresoEn ? [persona.ingresoEn.getTime()] : []))
      const quedanAdentro = despues.some((persona) => persona.ingresoEn && !persona.salidaEn)
      await tx.reserva.update({
        where: { id: reservaId },
        data: {
          ingresoEn: ingresos.length ? new Date(Math.min(...ingresos)) : null,
          ingresoPor: ingresos.length ? (reserva.ingresoEn ? undefined : quien) : null,
          salidaEn: ingresos.length && !quedanAdentro ? ahora : null,
        },
      })
      return cambios.length
    })

    refrescar()
    exigir(
      afectadas > 0,
      movimiento === "ingreso"
        ? "Ya figuraban adentro. Te mostramos cómo quedó."
        : movimiento === "salida"
          ? "No hay nadie adentro para marcar la salida."
          : "No había nada para deshacer.",
    )
    const personas = `${afectadas} ${afectadas === 1 ? "persona" : "personas"}`
    await anotar(sesion, {
      seccion: soloMesas ? "restaurante" : "puerta",
      accion: movimiento === "ingreso" ? "ingreso" : movimiento === "salida" ? "salida" : "deshacer",
      detalle:
        movimiento === "ingreso"
          ? `Marcó el ingreso de ${personas} de la reserva ${reservaId}, ${titular}`
          : movimiento === "salida"
            ? `Marcó la salida de ${personas} de la reserva ${reservaId}, ${titular}`
            : `Deshizo el último paso de ${personas} de la reserva ${reservaId}, ${titular}`,
      reservaId,
    })
    return { ok: true, personas: afectadas }
  })
}

const pedidoDeCobro = z.object({
  id: idDeReserva,
  forma: z.enum(["EFECTIVO", "DEBITO", "TRANSFERENCIA"]),
  importe: z.number().int().positive().max(50_000_000).optional(),
})

const nombreDeForma = { EFECTIVO: "efectivo", DEBITO: "débito", TRANSFERENCIA: "transferencia" } as const

/// Cobra a una reserva. Sin importe, cobra el saldo; con un importe igual al saldo
/// propuesto para esa forma, también aplica el descuento del efectivo.
export async function cobrar(pedido: z.input<typeof pedidoDeCobro>): Promise<Resultado<{ importe: number }>> {
  return accion("cobrar", async () => {
    const sesion = await permisoParaAccion("puerta", "caja")
    const entrada = pedidoDeCobro.safeParse(pedido)
    exigir(entrada.success, "Ese importe no se puede cobrar. Escribilo en pesos, sin puntos ni centavos.")
    const { id, forma, importe } = entrada.data
    const quien = sesion.user.name.slice(0, 80)

    const cobrado = await db().$transaction(async (tx) => {
      await exigirCajaActiva(tx, "reservas", "cobrar")
      const reserva = await tx.reserva.findUnique({
        where: { id },
        select: { estado: true, total: true, detalle: true, codigo: true, pagos: { select: { importe: true, descuento: true, forma: true } } },
      })
      if (!reserva || reserva.estado === "CANCELADA") throw new ErrorHumano("Esta reserva se canceló, así que no se le puede cobrar. Revisala en Reservas.")

      const aConfirmar = Boolean(detalleDe(reserva.detalle).cotizacion?.aConfirmar)
      const propuesto = cobroPropuesto(reserva.total, reserva.pagos, forma)
      let cobro: { importe: number; descuento: number }
      if (importe) {
        cobro = !aConfirmar && importe === propuesto.importe ? propuesto : { importe, descuento: 0 }
      } else {
        if (aConfirmar) throw new ErrorHumano("El total de esta reserva todavía no está cerrado. Cobrá con «Otro importe» y escribí el monto.")
        if (propuesto.importe === 0) throw new ErrorHumano("Esta reserva ya está paga. Si hay que cobrar algo más, usá «Otro importe».")
        cobro = propuesto
      }

      await tx.pago.create({
        data: {
          reservaId: id,
          fecha: aFechaDb(hoyEnElPredio()),
          forma,
          cuentaId: await cuentaDeCobro(tx, forma),
          ...cobro,
          detalle: importe ? "Cobro" : "Saldo",
          registradoPor: quien,
        },
      })
      await registrarActividad(tx, {
        usuario: quien,
        userId: sesion.user.id,
        seccion: "caja",
        accion: "cobro",
        detalle: `Cobró ${pesos(cobro.importe)} en ${nombreDeForma[forma]} a la reserva ${id} (${reserva.codigo})${cobro.descuento ? `, con ${pesos(cobro.descuento)} de descuento` : ""}`,
        reservaId: id,
        monto: cobro.importe,
      })
      return cobro.importe
    })

    refrescar()
    return { ok: true, importe: cobrado }
  })
}

const pedidoDeAnulacion = z.object({ pagoId: z.number().int().positive() })

/// Da de baja un cobro mal cargado. Es la única forma de corregir los cobros: desde la
/// Caja no se borran.
export async function anularCobro(pedido: z.input<typeof pedidoDeAnulacion>): Promise<Resultado<{ importe: number }>> {
  return accion("anularCobro", async () => {
    const sesion = await permisoParaAccion("puerta", "caja")
    const { pagoId } = pedidoDeAnulacion.parse(pedido)
    const quien = sesion.user.name.slice(0, 80)
    const importe = await db().$transaction(async (tx) => {
      await exigirCajaActiva(tx, "reservas", "anular el cobro")
      const pago = await tx.pago.findUnique({ where: { id: pagoId }, select: { importe: true, forma: true, fecha: true, reservaId: true, reserva: { select: { codigo: true } } } })
      if (!pago) throw new ErrorHumano("Ese cobro ya no estaba: alguien lo anuló antes. Te mostramos cómo quedó.")
      await tx.pago.delete({ where: { id: pagoId } })
      await registrarActividad(tx, {
        usuario: quien,
        userId: sesion.user.id,
        seccion: "caja",
        accion: "cobro anulado",
        detalle: `Anuló el cobro de ${pesos(pago.importe)} en ${nombreDeForma[pago.forma]} del ${deFechaDb(pago.fecha).split("-").reverse().join("/")} de la reserva ${pago.reservaId} (${pago.reserva.codigo})`,
        reservaId: pago.reservaId,
        monto: pago.importe,
      })
      return pago.importe
    })
    refrescar()
    revalidatePath("/panel/reservas", "layout")
    return { ok: true, importe }
  })
}
