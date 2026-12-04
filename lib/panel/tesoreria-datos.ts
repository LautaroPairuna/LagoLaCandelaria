import type { EstadoDeCaja, TipoDeCuenta } from "@/generated/prisma/enums"
import { cobroEnCaja, titularDe } from "@/lib/panel/caja"
import { esSeccionDeCaja, seccionDelLocal, type Seccion } from "@/lib/panel/libro-caja"
import { totalDeCuenta } from "@/lib/panel/local"
import { cuentaParaCobrar, nombreDeCaja, type MovimientoConEfecto, type TipoDeMovimiento } from "@/lib/panel/tesoreria"
import { aFechaDb, deFechaDb } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"

/// Un renglón de Tesorería: un movimiento cargado a mano o un cobro (de una reserva o de
/// una cuenta del bar o el restaurante), todos con la misma forma.
export type MovimientoDeTesoreria = MovimientoConEfecto & {
  clave: string
  origen: "movimiento" | "cobro" | "cuenta"
  id: number
  fecha: string
  hora: Date
  rubro: string | null
  concepto: string | null
  detalle: string
  proveedor: string | null
  socio: string | null
  registradoPor: string | null
  anuladoPor: string | null
  motivoAnulacion: string | null
  enlace: string | null
}

export type CuentaDeTesoreria = { id: number; nombre: string; tipo: TipoDeCuenta; alias: string; activa: boolean; paraCobrar: boolean; saldoInicial: number }
export type CajaDeTesoreria = { seccion: Seccion; nombre: string; estado: EstadoDeCaja; saldoInicial: number }

const conceptoDeLocal = { bar: "Bar", restaurante: "Restaurante" } as const

/// En el orden de la maqueta.
export const ordenDeCajas: Seccion[] = ["reservas", "bar", "restaurante", "predio"]

/// Todo lo que hace falta para Tesorería hasta una fecha: cuentas, cajas y todos los
/// renglones (los saldos se calculan sumando la historia completa).
export async function datosDeTesoreria(hasta: string) {
  const tope = { lte: aFechaDb(hasta) }
  const [cuentas, guardadas, manuales, pagos, mesas] = await Promise.all([
    db().cuentaBancaria.findMany({ orderBy: { id: "asc" }, select: { id: true, nombre: true, tipo: true, alias: true, activa: true, paraCobrar: true, saldoInicial: true } }),
    db().caja.findMany({ select: { seccion: true, estado: true, saldoInicial: true } }),
    db().movimientoCaja.findMany({ where: { fecha: tope } }),
    db().pago.findMany({
      where: { fecha: tope, ...cobroEnCaja },
      select: {
        id: true,
        fecha: true,
        creadoEn: true,
        forma: true,
        importe: true,
        cuentaId: true,
        registradoPor: true,
        reserva: { select: { id: true, codigo: true, institucion: true, cliente: { select: { nombre: true, apellido: true } } } },
      },
    }),
    db().cuentaDeMesa.findMany({
      where: { fecha: tope, estado: "COBRADA" },
      select: { id: true, local: true, fecha: true, mesa: true, titular: true, forma: true, cuentaId: true, cobradaEn: true, cobradaPor: true, items: { select: { precio: true, cantidad: true } } },
    }),
  ])

  // Un cobro por banco sin cuenta anotada (de antes de las cuentas) va a la de cobrar.
  const porDefecto = cuentaParaCobrar(cuentas)
  const cuentaDelCobro = (forma: string | null, cuentaId: number | null) => (forma && forma !== "EFECTIVO" ? (cuentaId ?? porDefecto) : null)
  const sinDestino = { destinoSeccion: null, destinoCuentaId: null, proveedor: null, socio: null, anuladoEn: null, anuladoPor: null, motivoAnulacion: null }

  const renglones: MovimientoDeTesoreria[] = [
    ...manuales.map((movimiento) => ({
      clave: `m${movimiento.id}`,
      origen: "movimiento" as const,
      id: movimiento.id,
      tipo: movimiento.tipo as TipoDeMovimiento,
      seccion: esSeccionDeCaja(movimiento.seccion) ? movimiento.seccion : "predio",
      cuentaId: movimiento.cuentaId,
      destinoSeccion: movimiento.destinoSeccion,
      destinoCuentaId: movimiento.destinoCuentaId,
      monto: movimiento.monto,
      fecha: deFechaDb(movimiento.fecha),
      hora: movimiento.creadoEn,
      rubro: movimiento.rubro,
      concepto: movimiento.concepto,
      detalle: movimiento.detalle,
      proveedor: movimiento.proveedor,
      socio: movimiento.socio,
      registradoPor: movimiento.registradoPor,
      anuladoEn: movimiento.anuladoEn,
      anuladoPor: movimiento.anuladoPor,
      motivoAnulacion: movimiento.motivoAnulacion,
      enlace: null,
    })),
    ...pagos.map((pago) => ({
      ...sinDestino,
      clave: `c${pago.id}`,
      origen: "cobro" as const,
      id: pago.id,
      tipo: "INGRESO" as const,
      seccion: "reservas",
      cuentaId: cuentaDelCobro(pago.forma, pago.cuentaId),
      monto: pago.importe,
      fecha: deFechaDb(pago.fecha),
      hora: pago.creadoEn,
      rubro: "Ventas por sector",
      concepto: "Entradas (Puerta)",
      detalle: `${titularDe(pago.reserva)} · reserva ${pago.reserva.id}`,
      registradoPor: pago.registradoPor,
      enlace: `/panel/reservas/${pago.reserva.id}`,
    })),
    ...mesas.flatMap((mesa) => {
      const monto = totalDeCuenta(mesa.items)
      if (!monto) return []
      const seccion = seccionDelLocal(mesa.local) as "bar" | "restaurante"
      return [
        {
          ...sinDestino,
          clave: `k${mesa.id}`,
          origen: "cuenta" as const,
          id: mesa.id,
          tipo: "INGRESO" as const,
          seccion,
          cuentaId: cuentaDelCobro(mesa.forma ?? "EFECTIVO", mesa.cuentaId),
          monto,
          fecha: deFechaDb(mesa.fecha),
          hora: mesa.cobradaEn ?? mesa.fecha,
          rubro: "Ventas por sector",
          concepto: conceptoDeLocal[seccion],
          detalle: `${mesa.mesa}${mesa.titular ? ` · ${mesa.titular}` : ""}`,
          registradoPor: mesa.cobradaPor,
          enlace: null,
        },
      ]
    }),
  ]
  renglones.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.hora.getTime() - a.hora.getTime())

  const cajas: CajaDeTesoreria[] = ordenDeCajas.map((seccion) => {
    const guardada = guardadas.find((caja) => caja.seccion === seccion)
    return { seccion, nombre: nombreDeCaja(seccion), estado: guardada?.estado ?? "ACTIVA", saldoInicial: guardada?.saldoInicial ?? 0 }
  })

  return { cuentas, cajas, renglones }
}

export type DatosDeTesoreria = Awaited<ReturnType<typeof datosDeTesoreria>>

/// El nombre de un medio: el efectivo o el nombre de la cuenta.
export function nombreDelMedio(cuentas: { id: number; nombre: string }[], cuentaId: number | null) {
  return cuentaId === null ? "Efectivo" : (cuentas.find((cuenta) => cuenta.id === cuentaId)?.nombre ?? "Banco")
}
