import {
  Prisma,
  type EstadoReserva,
  type FormaPago,
  type Modulo,
  type OrigenReserva,
} from "@/generated/prisma/client"
import type { Cotizacion, Grupo } from "@/lib/predio/cotizacion"
import { aFechaDb, deFechaDb, fechasEntre, sumarDiasIso } from "@/lib/predio/fechas"
import { claveDeHora } from "@/lib/predio/horario"
import { ErrorHumano } from "@/lib/errores"
import { db } from "@/lib/prisma"

const INTENTOS = 3
const MARGEN_DE_DIAS = 8

function duplicado(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
}

export function crearCodigo() {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const bytes = new Uint8Array(6)
  crypto.getRandomValues(bytes)
  let codigo = ""
  for (const byte of bytes) codigo += alfabeto[byte % alfabeto.length]
  return `LC-${codigo}`
}

/// Lo que se guarda en `reservas.detalle`. Las reservas de la web anterior traen además
/// la solicitud completa (versión 1); de todas se lee solo lo que está acá.
export type DetalleReserva = {
  version: 1 | 2
  cotizacion: Cotizacion
  lugares?: { id: string; nombre: string }[]
  extra?: Record<string, unknown>
}

export function detalleDe(valor: Prisma.JsonValue) {
  return valor as unknown as DetalleReserva
}

export async function ocupadosEntre(desde: string, hasta: string, unidades?: string[]) {
  const filas = await db().ocupacion.findMany({
    where: {
      fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) },
      ...(unidades ? { unidadId: { in: unidades } } : {}),
    },
    select: { unidadId: true },
    distinct: ["unidadId"],
  })
  return new Set(filas.map((fila) => fila.unidadId))
}

/// Por cada unidad, los días que tiene tomados ("2026-10-12") y, en las mesas, las horas
/// ("2026-10-12@13"). `sinReserva` deja afuera lo que ocupa una reserva que se modifica.
export async function ocupacionPorUnidad(desde: string, hasta: string, sinReserva?: number) {
  const filas = await db().ocupacion.findMany({
    where: { fecha: { gte: aFechaDb(desde), lte: aFechaDb(hasta) }, ...(sinReserva ? { reservaId: { not: sinReserva } } : {}) },
    select: { unidadId: true, fecha: true, hora: true },
  })
  const mapa = new Map<string, Set<string>>()
  for (const fila of filas) {
    const tomado = mapa.get(fila.unidadId) ?? new Set<string>()
    const fecha = deFechaDb(fila.fecha)
    tomado.add(fila.hora ? claveDeHora(fecha, fila.hora) : fecha)
    mapa.set(fila.unidadId, tomado)
  }
  return mapa
}

export type PersonaNueva = {
  familia: number
  responsable: boolean
  nombre: string
  apellido: string
  dni: string | null
  edad: number
  cud: boolean
  notas: string | null
}

export type NuevaReserva = {
  modulo: Modulo
  desde: string
  hasta: string
  ingreso: string
  salida: string
  cliente: { nombre: string; apellido: string; dni: string | null; email: string | null; telefono: string | null }
  grupo: Grupo
  cotizacion: Cotizacion
  institucion?: string | null
  cargo?: string | null
  edadesGrupo?: string | null
  propuesta?: string | null
  notas?: string | null
  formaPago?: FormaPago | null
  personas?: PersonaNueva[]
  extra?: Record<string, unknown>
  detalle?: Record<string, unknown>
  origen?: OrigenReserva
  estado?: EstadoReserva
  token?: string
  codigo?: string
  creadaEn?: Date
  /// Recibe qué unidades están tomadas en las fechas de la reserva (y unos días antes y
  /// después, para la regla de bungalows) y devuelve las que hay que ocupar, o null si
  /// no hay lugar. Se vuelve a llamar si otra reserva ganó el lugar mientras tanto.
  asignar?: (ocupacion: Map<string, Set<string>>) => string[] | null
  /// Las horas que ocupa cada unidad (mesas del restaurante). Sin horas, el día entero.
  horas?: number[]
  /// Horas de algunas unidades. El resto ocupa el día entero, salvo que no haya mapa y sí `horas`.
  horasPorUnidad?: Record<string, number[]>
  /// Días que ocupa cada unidad. Sin mapa, todas las fechas de la reserva.
  diasPorUnidad?: Record<string, string[]>
  /// Id de una reserva que se modifica: se reemplazan sus datos y sus lugares, y se
  /// conservan el número, el código, el token, los pagos y el estado.
  reemplaza?: number
}

export type ReservaCreada = { id: number; token: string; codigo: string; unidades: string[] }

function filasDeOcupacion(nueva: NuevaReserva, unidades: string[]) {
  const fechas = fechasEntre(nueva.desde, nueva.hasta)
  return unidades.flatMap((unidadId) => {
    const dias = nueva.diasPorUnidad?.[unidadId] ?? fechas
    const propias = nueva.horasPorUnidad?.[unidadId]
    const horas = propias?.length ? propias : !nueva.horasPorUnidad && nueva.horas?.length ? nueva.horas : [0]
    return dias.flatMap((fecha) => horas.map((hora) => ({ unidadId, fecha: aFechaDb(fecha), hora })))
  })
}

/// Locks the reservation row until the transaction ends and returns its current state.
/// Every writer that touches a reservation's places calls this first, so they all lock in
/// the same order (reservation, then places) and wait for each other instead of deadlocking.
export async function bloquearReserva(tx: Prisma.TransactionClient, id: number) {
  const [fila] = await tx.$queryRaw<{ estado: EstadoReserva; ingresoEn: Date | null }[]>`SELECT estado, ingresoEn FROM reservas WHERE id = ${id} FOR UPDATE`
  return fila
}

/// Cambia una reserva que ya existe: datos, cliente y lugares, en una transacción. Si
/// otro tomó un lugar mientras tanto, el índice único frena el cambio y no se toca nada.
async function reemplazarUnaVez(id: number, nueva: NuevaReserva, unidades: string[]) {
  const detalle = { version: 2, cotizacion: nueva.cotizacion, ...(nueva.extra ? { extra: nueva.extra } : {}), ...nueva.detalle }
  return db().$transaction(async (tx) => {
    // Stop if it was cancelled or checked in after the page looked at it.
    const fila = await bloquearReserva(tx, id)
    if (!fila) throw new ErrorHumano("No encontramos esa reserva. Abrila de nuevo desde Ver mi reserva.")
    if (fila.estado === "CANCELADA") throw new ErrorHumano("Esta reserva está cancelada: hacé una nueva.")
    if (fila.ingresoEn) throw new ErrorHumano("Esta reserva ya no se puede modificar por la web. Escribinos por WhatsApp.")
    const actual = await tx.reserva.findUniqueOrThrow({ where: { id }, select: { clienteId: true } })
    const { nombre, apellido, email, telefono } = nueva.cliente
    await tx.cliente.update({ where: { id: actual.clienteId }, data: { nombre, apellido, email, telefono } })
    await tx.ocupacion.deleteMany({ where: { reservaId: id } })
    // Las reservas nuevas guardan solo al titular: si traía la lista de personas, ya no
    // coincide con las cantidades nuevas.
    await tx.reservaPersona.deleteMany({ where: { reservaId: id } })
    await tx.ocupacion.createMany({ data: filasDeOcupacion(nueva, unidades).map((fila) => ({ ...fila, reservaId: id })) })
    return tx.reserva.update({
      where: { id },
      data: {
        desde: aFechaDb(nueva.desde),
        hasta: aFechaDb(nueva.hasta),
        ingreso: nueva.ingreso,
        salida: nueva.salida,
        institucion: nueva.institucion || null,
        propuesta: nueva.propuesta || null,
        notas: nueva.notas || null,
        formaPago: nueva.formaPago ?? null,
        ...nueva.grupo,
        total: nueva.cotizacion.total,
        detalle: detalle as Prisma.InputJsonValue,
        confirmacion: null,
        confirmacionEn: null,
      },
      select: { id: true, token: true, codigo: true },
    })
  })
}

async function crearUnaVez(nueva: NuevaReserva, codigo: string, unidades: string[]) {
  const detalle = {
    version: 2,
    cotizacion: nueva.cotizacion,
    ...(nueva.extra ? { extra: nueva.extra } : {}),
    ...nueva.detalle,
  }

  return db().$transaction(async (tx) => {
    const { cliente } = nueva
    const { id: clienteId } = cliente.dni
      ? await tx.cliente.upsert({
          where: { dni: cliente.dni },
          create: cliente,
          update: { nombre: cliente.nombre, apellido: cliente.apellido, email: cliente.email, telefono: cliente.telefono },
          select: { id: true },
        })
      : await tx.cliente.create({ data: cliente, select: { id: true } })

    return tx.reserva.create({
      data: {
        token: nueva.token,
        codigo,
        modulo: nueva.modulo,
        estado: nueva.estado,
        origen: nueva.origen,
        creadaEn: nueva.creadaEn,
        desde: aFechaDb(nueva.desde),
        hasta: aFechaDb(nueva.hasta),
        ingreso: nueva.ingreso,
        salida: nueva.salida,
        clienteId,
        institucion: nueva.institucion || null,
        cargo: nueva.cargo || null,
        edadesGrupo: nueva.edadesGrupo || null,
        propuesta: nueva.propuesta || null,
        notas: nueva.notas || null,
        formaPago: nueva.formaPago ?? null,
        ...nueva.grupo,
        total: nueva.cotizacion.total,
        detalle: detalle as Prisma.InputJsonValue,
        personas: { create: nueva.personas ?? [] },
        ocupaciones: { createMany: { data: filasDeOcupacion(nueva, unidades) } },
      },
      select: { id: true, token: true, codigo: true },
    })
  })
}

// El índice único de ocupaciones frena a la segunda reserva que pide el mismo lugar el
// mismo día. En ese caso se vuelve a leer la ocupación y se asigna de nuevo.
export async function crearReserva(nueva: NuevaReserva): Promise<ReservaCreada | { sinLugar: true }> {
  let codigo = nueva.codigo ?? crearCodigo()
  for (let intento = 1; ; intento += 1) {
    let unidades: string[] = []
    if (nueva.asignar) {
      const ocupacion = await ocupacionPorUnidad(sumarDiasIso(nueva.desde, -MARGEN_DE_DIAS), sumarDiasIso(nueva.hasta, MARGEN_DE_DIAS), nueva.reemplaza)
      const asignadas = nueva.asignar(ocupacion)
      if (!asignadas) return { sinLugar: true }
      unidades = asignadas
    }
    try {
      if (nueva.reemplaza) return { ...(await reemplazarUnaVez(nueva.reemplaza, nueva, unidades)), unidades }
      return { ...(await crearUnaVez(nueva, codigo, unidades)), unidades }
    } catch (error) {
      if (!duplicado(error) || intento >= INTENTOS) throw error
      if (!nueva.codigo) codigo = crearCodigo()
    }
  }
}

/// Si la unidad está libre esos días. Con `horas`, alcanza con que estén libres esas
/// horas; sin ellas, el día tiene que estar libre entero (ni una hora tomada).
export function libreEn(ocupacion: Map<string, Set<string>>, desde: string, hasta: string, horas?: number[]) {
  const fechas = fechasEntre(desde, hasta)
  return (unidadId: string) => {
    const tomado = ocupacion.get(unidadId)
    if (!tomado) return true
    return !fechas.some(
      (fecha) =>
        tomado.has(fecha) ||
        (horas ? horas.some((hora) => tomado.has(claveDeHora(fecha, hora))) : [...tomado].some((clave) => clave.startsWith(`${fecha}@`))),
    )
  }
}

export async function ticketDeReserva(token: string) {
  const reserva = await db().reserva.findUnique({
    where: { token },
    include: {
      cliente: true,
      personas: { orderBy: [{ familia: "asc" }, { id: "asc" }] },
      ocupaciones: { distinct: ["unidadId"], select: { unidad: { select: { id: true, tipo: true, etiqueta: true, numero: true } } } },
    },
  })
  if (!reserva) return null
  const detalle = detalleDe(reserva.detalle) as DetalleReserva & { almuerzo?: boolean; club?: string | null; pagoAnticipado?: boolean }
  return {
    numero: reserva.id,
    token: reserva.token,
    codigo: reserva.codigo,
    estado: reserva.estado,
    modulo: reserva.modulo,
    desde: deFechaDb(reserva.desde),
    hasta: deFechaDb(reserva.hasta),
    ingreso: reserva.ingreso,
    salida: reserva.salida,
    titular: { nombre: reserva.cliente.nombre, apellido: reserva.cliente.apellido, dni: reserva.cliente.dni },
    contacto: { email: reserva.cliente.email, telefono: reserva.cliente.telefono },
    institucion: reserva.institucion,
    cargo: reserva.cargo,
    propuesta: reserva.propuesta,
    grupo: { adultos: reserva.adultos, menores: reserva.menores, sinCargo: reserva.sinCargo },
    personas: reserva.personas.map(({ nombre, apellido, dni, edad, cud, notas, familia, responsable }) => ({
      nombre,
      apellido,
      dni,
      edad,
      cud,
      notas,
      familia,
      responsable,
    })),
    lugares: reserva.ocupaciones
      .map((item) => item.unidad)
      .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.numero - b.numero)
      .map((unidad) => ({ id: unidad.id, tipo: unidad.tipo, etiqueta: unidad.etiqueta })),
    formaPago: reserva.formaPago,
    cotizacion: detalle.cotizacion,
    almuerzo: Boolean(detalle.almuerzo),
    club: detalle.club ?? null,
    notas: reserva.notas,
    ingresado: reserva.ingresoEn !== null,
    confirmacion: reserva.confirmacion,
  }
}

export type TicketDatos = NonNullable<Awaited<ReturnType<typeof ticketDeReserva>>>
