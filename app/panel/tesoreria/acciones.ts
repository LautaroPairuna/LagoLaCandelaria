"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { accion, ErrorHumano, validar, type Resultado } from "@/lib/errores"
import { anotar } from "@/lib/panel/actividad"
import { efectivoDeCaja } from "@/lib/panel/caja"
import { esSeccionDeCaja, type Seccion } from "@/lib/panel/libro-caja"
import { permisoParaAccion } from "@/lib/panel/sesion"
import {
  CLAVE_DE_CONCEPTOS,
  CLAVE_DE_SOCIOS,
  datosDeCuenta,
  esquemaDeConceptos,
  esquemaDeSocios,
  nombreDeCaja,
  nombreDeTipo,
  pedidoDeMovimiento,
  problemaDelMovimiento,
  conceptosGuardados,
  sociosGuardados,
  problemaAlCerrarCaja,
  problemaAlPausarCuenta,
  saldoInicialDeCaja,
  type ConceptosDeCaja,
  type Socios,
} from "@/lib/panel/tesoreria"
import { exigirCajaActiva } from "@/lib/panel/cuenta-de-cobro"
import { aFechaDb, esFechaIso, hoyEnElPredio, sumarDiasIso } from "@/lib/predio/fechas"
import { pesos } from "@/lib/predio/tarifas"
import { db } from "@/lib/prisma"

const id = z.number().int().positive()
const version = z.iso.datetime().nullable()

// Pausar, activar y elegir la cuenta para cobrar leen todas las cuentas antes de cambiar
// una: bloquean las cuentas al empezar, así dos cambios a la vez van uno detrás del otro
// y no dejan el Lago sin cuenta para cobrar (ni con dos).
const bloquearCuentas = (tx: Prisma.TransactionClient) => tx.$queryRaw`SELECT id FROM cuentas_bancarias FOR UPDATE`

function listo(): Resultado {
  revalidatePath("/panel", "layout")
  return { ok: true }
}

function seccion(valor: string): Seccion {
  if (!esSeccionDeCaja(valor)) throw new ErrorHumano("Esa caja no existe. Actualizá la página.")
  return valor
}

export async function guardarCuenta(cuentaId: number | null, datos: z.input<typeof datosDeCuenta>): Promise<Resultado> {
  return accion("guardarCuenta", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const entrada = validar(datosDeCuenta, datos)
    if (cuentaId === null) {
      await db().cuentaBancaria.create({ data: entrada })
      await anotar(sesion, { seccion: "tesoreria", accion: "sumó cuenta", detalle: `Sumó la cuenta «${entrada.nombre}»` })
    } else {
      const { count } = await db().cuentaBancaria.updateMany({ where: { id: id.parse(cuentaId) }, data: entrada })
      if (count === 0) throw new ErrorHumano("Esa cuenta no existe. Actualizá la página.")
      await anotar(sesion, { seccion: "tesoreria", accion: "cambió cuenta", detalle: `Cambió la cuenta «${entrada.nombre}» (saldo inicial ${pesos(entrada.saldoInicial)})` })
    }
    return listo()
  })
}

export async function activarCuenta(cuentaId: number, activa: boolean): Promise<Resultado> {
  return accion("activarCuenta", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const elegida = id.parse(cuentaId)
    const nombre = await db().$transaction(async (tx) => {
      await bloquearCuentas(tx)
      const cuentas = await tx.cuentaBancaria.findMany({ select: { id: true, nombre: true, activa: true, paraCobrar: true }, orderBy: { id: "asc" } })
      const cuenta = cuentas.find((item) => item.id === elegida)
      if (!cuenta) throw new ErrorHumano("Esa cuenta no existe. Actualizá la página.")
      if (!z.boolean().parse(activa)) {
        const problema = problemaAlPausarCuenta(elegida, cuentas)
        if (problema) throw new ErrorHumano(problema)
      }
      await tx.cuentaBancaria.update({ where: { id: elegida }, data: { activa, ...(activa ? {} : { paraCobrar: false }) } })
      return cuenta.nombre
    })
    await anotar(sesion, { seccion: "tesoreria", accion: activa ? "activó cuenta" : "pausó cuenta", detalle: `${activa ? "Activó" : "Pausó"} la cuenta «${nombre}»` })
    return listo()
  })
}

export async function usarParaCobrar(cuentaId: number): Promise<Resultado> {
  return accion("usarParaCobrar", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const elegida = id.parse(cuentaId)
    const nombre = await db().$transaction(async (tx) => {
      await bloquearCuentas(tx)
      const cuenta = await tx.cuentaBancaria.findUnique({ where: { id: elegida }, select: { nombre: true, activa: true } })
      if (!cuenta) throw new ErrorHumano("Esa cuenta no existe. Actualizá la página.")
      if (!cuenta.activa) throw new ErrorHumano(`«${cuenta.nombre}» está en pausa: activala antes de usarla para cobrar.`)
      await tx.cuentaBancaria.updateMany({ where: { paraCobrar: true }, data: { paraCobrar: false } })
      await tx.cuentaBancaria.update({ where: { id: elegida }, data: { paraCobrar: true } })
      return cuenta.nombre
    })
    await anotar(sesion, { seccion: "tesoreria", accion: "cuenta para cobrar", detalle: `Ahora se cobra por banco en «${nombre}»` })
    return listo()
  })
}

export async function cambiarEstadoDeCaja(cual: string, estado: "ACTIVA" | "PAUSA" | "CERRADA"): Promise<Resultado> {
  return accion("cambiarEstadoDeCaja", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const caja = seccion(cual)
    const nuevo = z.enum(["ACTIVA", "PAUSA", "CERRADA"]).parse(estado)
    await db().$transaction(async (tx) => {
      // Bloquea la caja: un cobro o una carga que esté entrando termina antes, y los que
      // lleguen después ya la ven cerrada. Así el efectivo contado es el último.
      await tx.$queryRaw`SELECT seccion FROM cajas WHERE seccion = ${caja} FOR UPDATE`
      if (nuevo === "CERRADA") {
        const problema = problemaAlCerrarCaja(caja, await efectivoDeCaja(caja, hoyEnElPredio(), tx))
        if (problema) throw new ErrorHumano(problema)
      }
      await tx.caja.upsert({ where: { seccion: caja }, create: { seccion: caja, estado: nuevo }, update: { estado: nuevo } })
    })
    const texto = { ACTIVA: "Activó", PAUSA: "Pausó", CERRADA: "Cerró" }[nuevo]
    await anotar(sesion, { seccion: "tesoreria", accion: "estado de caja", detalle: `${texto} la ${nombreDeCaja(caja)}` })
    return listo()
  })
}

export async function guardarSaldoInicialDeCaja(cual: string, saldoInicial: number): Promise<Resultado> {
  return accion("guardarSaldoInicialDeCaja", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const caja = seccion(cual)
    const monto = validar(saldoInicialDeCaja, saldoInicial)
    await db().caja.upsert({ where: { seccion: caja }, create: { seccion: caja, saldoInicial: monto }, update: { saldoInicial: monto } })
    await anotar(sesion, { seccion: "tesoreria", accion: "saldo inicial", detalle: `Puso ${pesos(monto)} de efectivo inicial en la ${nombreDeCaja(caja)}` })
    return listo()
  })
}

const cambiadaPorOtro = (que: string) => `Alguien más cambió ${que} recién. Actualizá la página para ver cómo quedó.`

/// Guarda una lista de la tabla `contenidos` solo si sigue siendo la versión que vio el
/// panel: si otra persona la cambió en el medio, no se pisa.
async function guardarLista(clave: string, valor: object, versionVista: string | null, que: string, quien: string) {
  const vista = version.parse(versionVista)
  const datos = { valor, actualizadoPor: quien }
  if (vista === null) {
    const creada = await db()
      .contenido.create({ data: { clave, ...datos }, select: { actualizadoEn: true } })
      .catch(async (error: unknown) => {
        if (await db().contenido.findUnique({ where: { clave }, select: { clave: true } })) throw new ErrorHumano(cambiadaPorOtro(que))
        throw error
      })
    return creada.actualizadoEn.toISOString()
  }
  const actualizada = await db()
    .contenido.update({ where: { clave, actualizadoEn: new Date(vista) }, data: datos, select: { actualizadoEn: true } })
    .catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new ErrorHumano(cambiadaPorOtro(que))
      throw error
    })
  return actualizada.actualizadoEn.toISOString()
}

export async function guardarConceptos(valor: ConceptosDeCaja, versionVista: string | null): Promise<Resultado<{ version: string }>> {
  return accion("guardarConceptos", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const conceptos = validar(esquemaDeConceptos, valor)
    const nueva = await guardarLista(CLAVE_DE_CONCEPTOS, conceptos, versionVista, "los conceptos", sesion.user.name)
    await anotar(sesion, { seccion: "tesoreria", accion: "cambió conceptos", detalle: "Cambió los rubros y conceptos de caja" })
    revalidatePath("/panel", "layout")
    return { ok: true, version: nueva }
  })
}

export async function guardarSocios(valor: Socios, versionVista: string | null): Promise<Resultado<{ version: string }>> {
  return accion("guardarSocios", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const socios = validar(esquemaDeSocios, valor)
    const nueva = await guardarLista(CLAVE_DE_SOCIOS, socios, versionVista, "los socios", sesion.user.name)
    await anotar(sesion, { seccion: "tesoreria", accion: "cambió socios", detalle: `Socios: ${socios.socios.join(", ") || "ninguno"}` })
    revalidatePath("/panel", "layout")
    return { ok: true, version: nueva }
  })
}

/// Carga un ingreso, egreso, transferencia o retiro/aporte de socio desde Tesorería.
/// Rubro, concepto y socio se copian de las listas; cada tipo guarda solo lo suyo.
export async function registrarMovimiento(pedido: unknown): Promise<Resultado<{ id: number }>> {
  return accion("registrarMovimiento", async () => {
    const sesion = await permisoParaAccion("tesoreria")
    const datos = validar(pedidoDeMovimiento, pedido)
    const hoy = hoyEnElPredio()
    if (!esFechaIso(datos.fecha) || datos.fecha > hoy || datos.fecha < sumarDiasIso(hoy, -400)) throw new ErrorHumano("Elegí una fecha de hoy o anterior, dentro del último año.")
    const quien = sesion.user.name.slice(0, 80)

    const [cuentas, conceptos, socios] = await Promise.all([
      db().cuentaBancaria.findMany({ where: { activa: true }, select: { id: true, nombre: true } }),
      db().contenido.findUnique({ where: { clave: CLAVE_DE_CONCEPTOS }, select: { valor: true } }),
      db().contenido.findUnique({ where: { clave: CLAVE_DE_SOCIOS }, select: { valor: true } }),
    ])
    const problema = problemaDelMovimiento(datos, { conceptos: conceptosGuardados(conceptos?.valor), socios: sociosGuardados(socios?.valor), cuentasActivas: cuentas.map((cuenta) => cuenta.id) })
    if (problema) throw new ErrorHumano(problema)

    const esPase = datos.tipo === "TRANSFERENCIA"
    const conConcepto = datos.tipo === "INGRESO" || datos.tipo === "EGRESO"
    const conSocio = datos.tipo === "RETIRO_SOCIO" || datos.tipo === "APORTE_SOCIO"
    const movimiento = {
      tipo: datos.tipo,
      fecha: aFechaDb(datos.fecha),
      seccion: datos.seccion,
      cuentaId: datos.cuentaId,
      destinoSeccion: esPase ? datos.destinoSeccion : null,
      destinoCuentaId: esPase ? datos.destinoCuentaId : null,
      rubro: conConcepto ? datos.rubro : null,
      concepto: conConcepto ? datos.concepto : null,
      proveedor: datos.tipo === "EGRESO" ? datos.proveedor : null,
      socio: conSocio ? datos.socio : null,
      detalle: datos.detalle,
      monto: datos.monto,
      registradoPor: quien,
    }
    const medio = (cuentaId: number | null) => (cuentaId === null ? "efectivo" : (cuentas.find((cuenta) => cuenta.id === cuentaId)?.nombre ?? "banco"))
    const lugar = `${nombreDeCaja(datos.seccion)} · ${medio(datos.cuentaId)}`
    const que = esPase
      ? `una transferencia de ${pesos(datos.monto)} de ${lugar} a ${nombreDeCaja(datos.destinoSeccion ?? datos.seccion)} · ${medio(datos.destinoCuentaId)}`
      : `un ${nombreDeTipo[datos.tipo].toLowerCase()} de ${pesos(datos.monto)} en ${lugar}${conConcepto ? ` (${datos.rubro} · ${datos.concepto})` : conSocio ? ` (${datos.socio})` : ""}`

    const id = await db().$transaction(async (tx) => {
      await exigirCajaActiva(tx, [datos.seccion, movimiento.destinoSeccion ?? datos.seccion], "cargar movimientos")
      // Las cuentas se revisan de nuevo con bloqueo: nadie las pausa mientras se guarda.
      const usadas = [movimiento.cuentaId, movimiento.destinoCuentaId].filter((cuenta) => cuenta !== null)
      if (usadas.length) {
        const filas = await tx.$queryRaw<{ id: number; activa: number | boolean }[]>`SELECT id, activa FROM cuentas_bancarias WHERE id IN (${Prisma.join(usadas)}) FOR UPDATE`
        if (usadas.some((cuenta) => !filas.find((fila) => fila.id === cuenta && Boolean(fila.activa)))) throw new ErrorHumano("Esa cuenta se puso en pausa recién: elegí otra.")
      }
      const creado = await tx.movimientoCaja.create({ data: movimiento, select: { id: true } })
      return creado.id
    })
    await anotar(sesion, { seccion: "caja", accion: "movimiento", detalle: `Cargó ${que}${datos.detalle ? `: ${datos.detalle}` : ""}`.slice(0, 255), monto: datos.monto })
    revalidatePath("/panel", "layout")
    return { ok: true, id }
  })
}
