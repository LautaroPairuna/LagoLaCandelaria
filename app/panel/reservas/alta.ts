"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { accion, ErrorHumano, exigir, type Resultado } from "@/lib/errores"
import { anotar, registrarActividad } from "@/lib/panel/actividad"
import { cuentaDeCobro, exigirCajaActiva, exigirCajaActivaAntes } from "@/lib/panel/cuenta-de-cobro"
import { cobroPropuesto } from "@/lib/panel/libro-caja"
import { puedeVer } from "@/lib/panel/roles"
import { permisoParaAccion } from "@/lib/panel/sesion"
import { diasEspeciales, lugaresDisponibles, type LugarDisponible } from "@/lib/disponibilidad"
import { tipoDeDia } from "@/lib/predio/calendario"
import { cotizarDia } from "@/lib/predio/cotizacion"
import { aFechaDb, esFechaIso, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { personasQueOcupan, revisarEleccionDelPanel } from "@/lib/predio/eleccion"
import { inventario } from "@/lib/predio/inventario"
import { nombreDeUnidad } from "@/lib/predio/nombres"
import { pesos } from "@/lib/predio/tarifas"
import { leerPrecios } from "@/lib/precios"
import { db } from "@/lib/prisma"
import { nombre, telefono } from "@/lib/reserva-familia"
import { crearReserva, libreEn } from "@/lib/reservas"

const cantidad = (maximo: number) => z.number("Escribí cuántos son.").int("Escribí cuántos son.").min(0, "Revisá la cantidad.").max(maximo, `Para más de ${maximo}, cargalo como grupo.`)
const lugaresPermitidos = ["PARRILLA", "QUINCHO", "GAZEBO", "PALAPA"] as const

const pedidoDeAlta = z
  .object({
    fecha: z.string(),
    nombre,
    apellido: nombre,
    dni: z
      .string()
      .trim()
      .regex(/^\d{7,8}$|^$/, "El DNI va con 7 u 8 números, sin puntos.")
      .optional(),
    telefono: z.string().trim().optional(),
    adultos: cantidad(200),
    menores: cantidad(200),
    sinCargo: cantidad(200),
    zona: z.enum(["parrilla", "playa"]).optional(),
    unidadIds: z.array(z.string().max(24)).max(40).optional(),
    notas: z.string().trim().max(500, "Es muy largo: resumilo en 500 letras.").optional(),
    cobro: z.enum(["EFECTIVO", "DEBITO", "TRANSFERENCIA"]).optional(),
    ingresan: z.boolean().optional(),
  })
  .refine((datos) => datos.adultos >= 1, { path: ["adultos"], message: "Tiene que venir al menos un adulto." })

/// Una reserva cargada desde el panel: alguien que llegó sin avisar (en Puerta, con
/// cobro e ingreso en el mismo paso) o que reservó por teléfono (en Reservas).
export async function reservarEnElPredio(pedido: z.input<typeof pedidoDeAlta>): Promise<Resultado<{ id: number }>> {
  return accion("reservarEnElPredio", async () => {
    const sesion = await permisoParaAccion("puerta", "reservas")
    const datos = pedidoDeAlta.parse(pedido)
    const hoy = hoyEnElPredio()
    exigir(esFechaIso(datos.fecha) && datos.fecha >= hoy && datos.fecha <= sumarDiasIso(hoy, 365), "Elegí un día de hoy en adelante, dentro del próximo año.")
    const cobra = Boolean(datos.cobro)
    const ingresan = Boolean(datos.ingresan)
    exigir(!cobra || puedeVer(sesion.user.role, "puerta") || puedeVer(sesion.user.role, "caja"), "Tu usuario no puede cobrar: cargá la reserva sin cobro y la cobran en Puerta.")
    exigir(!ingresan || (puedeVer(sesion.user.role, "puerta") && datos.fecha === hoy), "El ingreso se marca en Puerta, el día que llegan.")

    let tel: string | null = null
    if (datos.telefono) {
      const leido = telefono.safeParse(datos.telefono)
      if (!leido.success) throw new ErrorHumano("El teléfono va con característica y número, 10 dígitos en total (por ejemplo 11 3009 1020).")
      tel = leido.data
    }
    const grupo = { adultos: datos.adultos, menores: datos.menores, sinCargo: datos.sinCargo }
    const unidades = (datos.unidadIds ?? []).map((id) => inventario.find((item) => item.id === id))
    exigir(
      unidades.every((unidad) => unidad && (lugaresPermitidos as readonly string[]).includes(unidad.tipo)),
      "Ese lugar no se puede elegir acá. Elegí otro o dejalo sin lugar.",
    )
    const elegidas = unidades.filter((unidad) => unidad !== undefined)
    if (elegidas.length) {
      const revision = revisarEleccionDelPanel(datos.zona ?? "parrilla", personasQueOcupan(grupo), elegidas)
      if (!revision.ok) throw new ErrorHumano(revision.mensaje)
    }

    const cotizacion = cotizarDia(grupo, tipoDeDia(datos.fecha, await diasEspeciales(datos.fecha, datos.fecha)), await leerPrecios())
    const quien = sesion.user.name.slice(0, 80)
    // Con la Caja Puerta en pausa no se cobra: se avisa antes de guardar la reserva.
    if (cobra) await exigirCajaActivaAntes("reservas", "cobrar")
    const creada = await crearReserva({
      modulo: "FINDE_FAMILIA",
      origen: "PREDIO",
      estado: "CONFIRMADA",
      desde: datos.fecha,
      hasta: datos.fecha,
      ingreso: "10:00",
      salida: "19:00",
      cliente: { nombre: datos.nombre, apellido: datos.apellido, dni: datos.dni || null, email: null, telefono: tel },
      grupo,
      cotizacion,
      propuesta: elegidas.length ? (datos.zona === "playa" ? "Gazebo o palapa" : "Parrilla") : null,
      notas: [datos.fecha === hoy ? `Llegó sin reserva. La cargó ${quien}.` : `Reserva tomada por ${quien}.`, datos.notas].filter(Boolean).join(" "),
      asignar: elegidas.length
        ? (ocupacion) => (elegidas.every((unidad) => libreEn(ocupacion, datos.fecha, datos.fecha)(unidad.id)) ? elegidas.map((unidad) => unidad.id) : null)
        : undefined,
    })
    if ("sinLugar" in creada) {
      throw new ErrorHumano(`${elegidas.length === 1 ? `La ${nombreDeUnidad[elegidas[0].tipo].toLowerCase()} ${elegidas[0].etiqueta} ya está tomada` : "Alguno de esos lugares ya está tomado"} ese día. Elegí otro.`)
    }

    // Si la caja se pausó justo entre el aviso y el cobro, la reserva ya quedó cargada:
    // se anota igual y se avisa que falta cobrarla.
    let sinCobrar: string | null = null
    if (cobra || ingresan) {
      await db().$transaction(async (tx) => {
        if (datos.cobro) {
          const propuesto = cobroPropuesto(cotizacion.total, [], datos.cobro)
          if (propuesto.importe > 0) {
            await exigirCajaActiva(tx, "reservas", "cobrar")
            await tx.pago.create({
              data: { reservaId: creada.id, fecha: aFechaDb(hoy), forma: datos.cobro, cuentaId: await cuentaDeCobro(tx, datos.cobro), ...propuesto, detalle: "Saldo", registradoPor: quien },
            })
            await registrarActividad(tx, {
              usuario: quien,
              userId: sesion.user.id,
              seccion: "caja",
              accion: "cobro",
              detalle: `Cobró ${pesos(propuesto.importe)} en ${datos.cobro === "DEBITO" ? "débito" : datos.cobro.toLowerCase()} a la reserva ${creada.id} (${creada.codigo}), cargada en el predio`,
              reservaId: creada.id,
              monto: propuesto.importe,
            })
          }
        }
        if (ingresan) await tx.reserva.update({ where: { id: creada.id }, data: { ingresoEn: new Date(), ingresoPor: quien } })
      }).catch((error: unknown) => {
        if (!(error instanceof ErrorHumano)) throw error
        sinCobrar = error.message
      })
    }

    for (const ruta of ["/panel/puerta", "/panel/reservas", "/panel/ocupacion", "/panel/lugares", "/panel/caja"]) revalidatePath(ruta, "layout")
    await anotar(sesion, {
      seccion: datos.fecha === hoy ? "puerta" : "reservas",
      accion: "reserva cargada",
      detalle: `Cargó la reserva ${creada.id} (${creada.codigo}) de ${datos.nombre} ${datos.apellido} para el ${datos.fecha.split("-").reverse().join("/")}, ${grupo.adultos + grupo.menores + grupo.sinCargo} personas${datos.fecha === hoy ? ", llegó sin reserva" : ""}${ingresan ? ", ya ingresaron" : ""}`,
      reservaId: creada.id,
    })
    if (sinCobrar) throw new ErrorHumano(`La reserva ${creada.id} quedó cargada, pero no se cobró ni se marcó el ingreso. ${sinCobrar}`)
    return { ok: true, id: creada.id }
  })
}

/// Los lugares libres de un día para cargar una reserva desde el panel: todos los del
/// predio, no solo el cupo que se ofrece en la web.
export async function lugaresLibresDelPanel(pedido: { zona: "parrilla" | "playa"; fecha: string }): Promise<Resultado<{ lugares: LugarDisponible[] }>> {
  return accion("lugaresLibresDelPanel", async () => {
    await permisoParaAccion("puerta", "reservas")
    const { zona, fecha } = z.object({ zona: z.enum(["parrilla", "playa"]), fecha: z.string() }).parse(pedido)
    exigir(esFechaIso(fecha), "Elegí un día.")
    const lugares = await lugaresDisponibles(zona, fecha, fecha, undefined, undefined, true)
    return { ok: true, lugares: lugares.filter((lugar) => lugar.estado !== "ocupado") }
  })
}
