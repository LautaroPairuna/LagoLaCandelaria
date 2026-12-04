import type { FormaPago, Local, TipoMovimiento } from "@/generated/prisma/enums"
import { saldoDe } from "@/lib/panel/cobros"
import { conDescuentoEfectivo } from "@/lib/predio/tarifas"

/// Efectivo o banco (cualquier cuenta). Las cuentas de a una se ven en Tesorería.
export type Cajon = "EFECTIVO" | "BANCO"

export const cajones: { id: Cajon; nombre: string; detalle: string }[] = [
  { id: "EFECTIVO", nombre: "Caja · Efectivo", detalle: "Lo que está en el mostrador" },
  { id: "BANCO", nombre: "Banco · Transferencia", detalle: "Transferencias, tarjeta y otros medios" },
]

export const nombreDelCajon: Record<Cajon, string> = { EFECTIVO: "Efectivo", BANCO: "Banco" }

/// De dónde viene cada renglón. Reservas (Puerta), restaurante y bar tienen su caja, con sus
/// cobros y sus propios egresos y pases; los del predio se cargan en la caja general, que
/// ve todo.
export type Seccion = "reservas" | "restaurante" | "bar" | "predio"

export const secciones: Seccion[] = ["reservas", "restaurante", "bar", "predio"]

export const nombreDeSeccion: Record<Seccion, string> = { reservas: "Reservas", restaurante: "Restaurante", bar: "Bar", predio: "Predio" }

export function seccionDelLocal(local: Local): Seccion {
  return local === "RESTAURANTE" ? "restaurante" : "bar"
}

/// El efectivo va al cajón del mostrador; todo lo demás (transferencia, débito) al banco.
export function cajonDe(forma: FormaPago): Cajon {
  return forma === "EFECTIVO" ? "EFECTIVO" : "BANCO"
}

const cajonDeCuenta = (cuentaId: number | null): Cajon => (cuentaId === null ? "EFECTIVO" : "BANCO")

/// Un renglón de la caja. Los cobros de reservas y las cuentas de los locales no se
/// borran desde la caja (se corrigen donde se cargaron); los movimientos manuales sí.
export type Renglon = {
  clave: string
  seccion: Seccion
  fecha: string
  hora: Date
  cajon: Cajon
  sentido: "ingreso" | "egreso"
  monto: number
  concepto: string
  registradoPor: string | null
} & (
  | { origen: "cobro"; reservaId: number; codigo: string; forma: FormaPago; descuento: number }
  | { origen: "cuenta"; local: Local; cuentaId: number; forma: FormaPago }
  | { origen: "movimiento"; movimientoId: number; tipo: TipoMovimiento; anulacion: Anulacion | null }
)

/// Un movimiento anulado se sigue viendo, tachado, pero no suma.
export type Anulacion = { en: Date; por: string | null; motivo: string | null }

export const cuenta = (renglon: object) => !("anulacion" in renglon && renglon.anulacion)

export type MovimientoLeido = {
  id: number
  tipo: TipoMovimiento
  cuentaId: number | null
  destinoSeccion: string | null
  destinoCuentaId: number | null
  fecha: string
  rubro: string | null
  concepto: string | null
  detalle: string
  monto: number
  registradoPor: string | null
  creadoEn: Date
  anuladoEn: Date | null
  anuladoPor?: string | null
  motivoAnulacion?: string | null
  seccion?: string
}

export function esSeccionDeCaja(valor: unknown): valor is Seccion {
  return typeof valor === "string" && (secciones as string[]).includes(valor)
}

const sentidoDe: Record<Exclude<TipoMovimiento, "TRANSFERENCIA">, "ingreso" | "egreso"> = {
  INGRESO: "ingreso",
  APORTE_SOCIO: "ingreso",
  EGRESO: "egreso",
  RETIRO_SOCIO: "egreso",
}

/// Un movimiento manual en renglones: una transferencia son dos, la salida de un lugar y
/// la entrada al otro (que puede ser de otra caja). Lo anulado va con su anulación.
export function renglonesDeMovimiento(movimiento: MovimientoLeido): Renglon[] {
  const seccion = esSeccionDeCaja(movimiento.seccion) ? movimiento.seccion : "predio"
  const base = {
    origen: "movimiento" as const,
    seccion,
    movimientoId: movimiento.id,
    tipo: movimiento.tipo,
    fecha: movimiento.fecha,
    hora: movimiento.creadoEn,
    monto: movimiento.monto,
    concepto: [movimiento.concepto, movimiento.detalle].filter(Boolean).join(" · "),
    registradoPor: movimiento.registradoPor,
    anulacion: movimiento.anuladoEn ? { en: movimiento.anuladoEn, por: movimiento.anuladoPor ?? null, motivo: movimiento.motivoAnulacion ?? null } : null,
  }
  if (movimiento.tipo === "TRANSFERENCIA") {
    const destino = esSeccionDeCaja(movimiento.destinoSeccion) ? movimiento.destinoSeccion : seccion
    return [
      { ...base, clave: `m${movimiento.id}-sale`, cajon: cajonDeCuenta(movimiento.cuentaId), sentido: "egreso" },
      { ...base, seccion: destino, clave: `m${movimiento.id}-entra`, cajon: cajonDeCuenta(movimiento.destinoCuentaId), sentido: "ingreso" },
    ]
  }
  return [{ ...base, clave: `m${movimiento.id}`, cajon: cajonDeCuenta(movimiento.cuentaId), sentido: sentidoDe[movimiento.tipo] }]
}

export type TotalesDelCajon = { ingreso: number; egreso: number }

/// Lo que entró en el período por sección y cajón (para la caja general).
export function ingresosPorSeccion(renglones: Pick<Renglon, "seccion" | "cajon" | "sentido" | "monto">[]) {
  const tabla = Object.fromEntries(secciones.map((seccion) => [seccion, { EFECTIVO: 0, BANCO: 0 } as Record<Cajon, number>])) as Record<Seccion, Record<Cajon, number>>
  for (const renglon of renglones.filter(cuenta)) tabla[renglon.seccion][renglon.cajon] += renglon.sentido === "ingreso" ? renglon.monto : -renglon.monto
  return tabla
}

export function totalesPorCajon(renglones: Pick<Renglon, "cajon" | "sentido" | "monto">[]): Record<Cajon, TotalesDelCajon> {
  const totales: Record<Cajon, TotalesDelCajon> = { EFECTIVO: { ingreso: 0, egreso: 0 }, BANCO: { ingreso: 0, egreso: 0 } }
  for (const renglon of renglones.filter(cuenta)) totales[renglon.cajon][renglon.sentido] += renglon.monto
  return totales
}

type PagoParaDeuda = { importe: number; descuento: number; forma: FormaPago }

/// Lo que falta cobrar de una reserva. El precio de lista es el de transferencia (con el
/// recargo del 10 %): si todo se paga en efectivo se cobra sin el recargo; si alguna parte
/// entró por banco, se cobra el precio de lista. La diferencia se guarda como descuento.
export function deudaDe(total: number, pagos: PagoParaDeuda[]) {
  const saldo = saldoDe(total, pagos)
  const conBanco = pagos.some((pago) => cajonDe(pago.forma) === "BANCO")
  const pagado = pagos.reduce((suma, pago) => suma + pago.importe, 0)
  const efectivo = conBanco ? saldo : Math.min(Math.max(conDescuentoEfectivo(total) - pagado, 0), saldo)
  return { saldo, efectivo, pierdeDescuento: conBanco }
}

/// Lo que se propone cobrar del saldo con una forma de pago. El descuento se guarda
/// aparte para que el saldo quede en cero.
export function cobroPropuesto(total: number, pagos: PagoParaDeuda[], forma: FormaPago) {
  const deuda = deudaDe(total, pagos)
  if (forma !== "EFECTIVO") return { importe: deuda.saldo, descuento: 0 }
  return { importe: deuda.efectivo, descuento: deuda.saldo - deuda.efectivo }
}
