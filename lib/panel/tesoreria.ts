import { z } from "zod"

import type { PanelId } from "@/lib/panel/roles"

/// Tesorería: cuentas de banco, conceptos de caja, socios y cómo cada movimiento mueve la
/// plata entre lugares. Un lugar es una caja (la sección) y un medio: el efectivo
/// (`cuentaId` null) o una cuenta de banco.

export const CLAVE_DE_CONCEPTOS = "conceptos-de-caja"
export const CLAVE_DE_SOCIOS = "socios"

export type TipoDeMovimiento = "INGRESO" | "EGRESO" | "TRANSFERENCIA" | "RETIRO_SOCIO" | "APORTE_SOCIO"

export const nombreDeTipo: Record<TipoDeMovimiento, string> = {
  INGRESO: "Ingreso",
  EGRESO: "Egreso",
  TRANSFERENCIA: "Transferencia",
  RETIRO_SOCIO: "Retiro de socio",
  APORTE_SOCIO: "Aporte de socio",
}

const sinRepetir = (lista: string[]) => new Set(lista.map((item) => item.trim().toLowerCase())).size === lista.length

const nombre = (que: string, largo: number) =>
  z
    .string()
    .trim()
    .min(1, `Escribí el nombre del ${que}.`)
    .max(largo, `El nombre del ${que} es muy largo: hasta ${largo} letras.`)

const esquemaDeRubro = z.object({
  nombre: nombre("rubro", 40),
  conceptos: z
    .array(nombre("concepto", 40))
    .min(1, "Cada rubro necesita al menos un concepto.")
    .max(30, "Hasta 30 conceptos por rubro.")
    .refine(sinRepetir, "Hay dos conceptos con el mismo nombre en un rubro."),
})

const rubros = z
  .array(esquemaDeRubro)
  .min(1, "Tiene que haber al menos un rubro.")
  .max(30, "Hasta 30 rubros.")
  .refine((lista) => sinRepetir(lista.map((rubro) => rubro.nombre)), "Hay dos rubros con el mismo nombre.")

export const esquemaDeConceptos = z.object({ ingresos: rubros, egresos: rubros })
export type ConceptosDeCaja = z.output<typeof esquemaDeConceptos>

const r = (nombre: string, conceptos: string[]) => ({ nombre, conceptos })

/// Los de la maqueta del dueño.
export const conceptosDeFabrica: ConceptosDeCaja = {
  ingresos: [
    r("Ventas por sector", ["Entradas (Puerta)", "Bungalows", "Bar", "Restaurante"]),
    r("Grupos y colegios", ["Campamentos", "Jornadas estudiantiles", "Deportes en la naturaleza", "Señas y saldos"]),
    r("Eventos y espacios", ["Cumpleaños", "Empresas", "Alquiler de quinchos"]),
    r("Otros ingresos", ["Intereses y plazo fijo", "Recupero de gastos", "Varios"]),
  ],
  egresos: [
    r("Personal", ["Sueldos", "Adelantos", "Cargas sociales (931)", "Sindicato (SUTEP)", "Mutual (AMERA)"]),
    r("Honorarios", ["Profes de actividades", "Contador", "Programador", "Otros honorarios"]),
    r("Proveedores", ["Bar", "Restaurante", "Insumos de actividades", "Limpieza"]),
    r("Mantenimiento", ["Predio y parque", "Pileta", "Actividades", "Bungalows", "Vehículos y máquinas"]),
    r("Servicios", ["Luz", "Gas", "Agua", "Internet y teléfono"]),
    r("Impuestos y tasas", ["Seguridad e Higiene", "Ingresos Brutos", "ARBA", "Monotributos"]),
    r("Gastos bancarios", ["Impuesto al débito", "Impuesto al crédito", "SIRCREB", "Comisiones", "Cheques"]),
    r("Publicidad", ["Google", "Meta", "Folletería"]),
    r("Seguros", ["Seguros"]),
    r("Combustible", ["Combustible"]),
    r("Otros egresos", ["Varios"]),
  ],
}

export function conceptosGuardados(valor: unknown): ConceptosDeCaja {
  const leido = esquemaDeConceptos.safeParse(valor)
  return leido.success ? leido.data : conceptosDeFabrica
}

export function existeConcepto(conceptos: ConceptosDeCaja, tipo: "INGRESO" | "EGRESO", rubro: string, concepto: string) {
  const lista = tipo === "INGRESO" ? conceptos.ingresos : conceptos.egresos
  return lista.some((item) => item.nombre === rubro && item.conceptos.includes(concepto))
}

export const esquemaDeSocios = z.object({
  socios: z
    .array(nombre("socio", 40))
    .max(12, "Hasta 12 socios.")
    .refine(sinRepetir, "Hay dos socios con el mismo nombre."),
})
export type Socios = z.output<typeof esquemaDeSocios>

export const sociosDeFabrica: Socios = { socios: ["Roberto", "Guillermo", "Toby", "Nahuel"] }

export function sociosGuardados(valor: unknown): Socios {
  const leido = esquemaDeSocios.safeParse(valor)
  return leido.success ? leido.data : sociosDeFabrica
}

export type MovimientoConEfecto = {
  tipo: TipoDeMovimiento
  seccion: string
  cuentaId: number | null
  destinoSeccion: string | null
  destinoCuentaId: number | null
  monto: number
  anuladoEn: Date | null
}

/// Qué lugares mirar: sin `seccion`, todas las cajas; sin `cuentaId` (undefined), todos
/// los medios; `cuentaId: null` es el efectivo.
export type FiltroDeLugar = { seccion?: string; cuentaId?: number | null }

const coincide = (filtro: FiltroDeLugar, seccion: string, cuentaId: number | null) =>
  (filtro.seccion === undefined || filtro.seccion === seccion) && (filtro.cuentaId === undefined || filtro.cuentaId === cuentaId)

/// Cuánto suma (+) o resta (−) un movimiento en los lugares del filtro.
export function efectoEn(movimiento: MovimientoConEfecto, filtro: FiltroDeLugar) {
  if (movimiento.anuladoEn) return 0
  const enOrigen = coincide(filtro, movimiento.seccion, movimiento.cuentaId)
  switch (movimiento.tipo) {
    case "INGRESO":
    case "APORTE_SOCIO":
      return enOrigen ? movimiento.monto : 0
    case "EGRESO":
    case "RETIRO_SOCIO":
      return enOrigen ? -movimiento.monto : 0
    case "TRANSFERENCIA": {
      const enDestino = movimiento.destinoSeccion !== null && coincide(filtro, movimiento.destinoSeccion, movimiento.destinoCuentaId)
      return (enDestino ? movimiento.monto : 0) - (enOrigen ? movimiento.monto : 0)
    }
  }
}

const pesosEnteros = (que: string) =>
  z.number(`Escribí ${que} en pesos, sin puntos.`).int(`Escribí ${que} en pesos, sin centavos.`).min(-500_000_000).max(500_000_000, `${que} es demasiado grande. Revisalo.`)

/// Lo que se edita de una cuenta en Configurar.
export const datosDeCuenta = z.object({
  nombre: nombre("banco o billetera", 60),
  tipo: z.enum(["BANCO", "BILLETERA"], "Elegí si es un banco o una billetera virtual."),
  alias: z.string().trim().max(60, "El alias es muy largo."),
  cbu: z
    .string()
    .trim()
    .refine((valor) => valor === "" || /^\d{22}$/.test(valor), "El CBU o CVU tiene 22 números, sin espacios."),
  saldoInicial: pesosEnteros("el saldo inicial"),
})

export const saldoInicialDeCaja = pesosEnteros("el saldo inicial").min(0, "El efectivo inicial no puede ser negativo.")

type CuentaParaElegir = { id: number; activa: boolean; paraCobrar: boolean }

/// La cuenta donde entran los cobros por banco: la marcada para cobrar o, si no hay, la
/// primera activa.
export function cuentaParaCobrar(cuentas: CuentaParaElegir[]) {
  const activas = cuentas.filter((cuenta) => cuenta.activa)
  return (activas.find((cuenta) => cuenta.paraCobrar) ?? activas[0])?.id ?? null
}

export function problemaAlPausarCuenta(id: number, cuentas: CuentaParaElegir[]) {
  if (cuentaParaCobrar(cuentas) === id) return "Esta es la cuenta para cobrar: elegí otra para cobrar antes de pausarla."
  return null
}

const nombresDeCaja: Record<string, string> = { reservas: "Caja Puerta", bar: "Caja Bar", restaurante: "Caja Restaurante", predio: "Caja Principal" }

export const nombreDeCaja = (seccion: string) => nombresDeCaja[seccion] ?? `Caja ${seccion}`

export type EstadoDeCaja = "ACTIVA" | "PAUSA" | "CERRADA"

/// Con la caja en pausa o cerrada no entra ni sale nada (cobros, cargas, anulaciones)
/// hasta que vuelve a estar activa.
export function mensajeDeCajaInactiva(seccion: string, estado: EstadoDeCaja, que: string) {
  if (estado === "ACTIVA") return null
  return `La ${nombreDeCaja(seccion)} está ${estado === "PAUSA" ? "en pausa" : "cerrada"}: no se puede ${que} hasta que vuelva a estar activa (Tesorería → Configurar).`
}

export function problemaAlCerrarCaja(seccion: string, efectivo: number) {
  if (seccion === "predio") return "La Caja Principal no se cierra: se puede pausar."
  if (efectivo !== 0) return "Para cerrar la caja, el efectivo tiene que quedar en cero: pasalo antes a otra caja."
  return null
}

type ConFecha = MovimientoConEfecto & { fecha: string }

export type ResumenDeLugar = { inicial: number; ingresos: number; egresos: number; socios: number; transferencias: number; final: number }

/// Lo que pasó en un lugar en el período: el saldo al empezar (con el inicial cargado
/// en Configurar), ingresos, egresos, socios (aportes menos retiros) y transferencias
/// (lo que entró menos lo que salió), y el saldo al terminar.
export function resumenDeLugar(movimientos: ConFecha[], filtro: FiltroDeLugar, desde: string, hasta: string, saldoInicial: number): ResumenDeLugar {
  const resumen = { inicial: saldoInicial, ingresos: 0, egresos: 0, socios: 0, transferencias: 0 }
  for (const movimiento of movimientos) {
    if (movimiento.fecha > hasta) continue
    const efecto = efectoEn(movimiento, filtro)
    if (!efecto) continue
    if (movimiento.fecha < desde) resumen.inicial += efecto
    else if (movimiento.tipo === "INGRESO") resumen.ingresos += efecto
    else if (movimiento.tipo === "EGRESO") resumen.egresos -= efecto
    else if (movimiento.tipo === "TRANSFERENCIA") resumen.transferencias += efecto
    else resumen.socios += efecto
  }
  return { ...resumen, final: resumen.inicial + resumen.ingresos - resumen.egresos + resumen.socios + resumen.transferencias }
}

/// Lo cargado en Configurar: el efectivo inicial de cada caja y el saldo inicial de cada
/// cuenta, que es de la Caja Principal.
export function saldoInicialDe(filtro: FiltroDeLugar, cajas: { seccion: string; saldoInicial: number }[], cuentas: { id: number; saldoInicial: number }[]) {
  const efectivo = cajas.filter((caja) => coincide(filtro, caja.seccion, null)).reduce((suma, caja) => suma + caja.saldoInicial, 0)
  const enCuentas = cuentas.filter((cuenta) => coincide(filtro, "predio", cuenta.id)).reduce((suma, cuenta) => suma + cuenta.saldoInicial, 0)
  return efectivo + enCuentas
}

/// Los renglones de una cuenta, del más viejo al más nuevo, con el saldo después de cada
/// uno: es lo que se compara con el extracto.
export function conSaldo<T extends ConFecha & { hora: Date }>(movimientos: T[], cuentaId: number, inicial: number) {
  let saldo = inicial
  return movimientos
    .map((movimiento) => ({ movimiento, efecto: efectoEn(movimiento, { cuentaId }) }))
    .filter(({ efecto }) => efecto !== 0)
    .sort((a, b) => a.movimiento.fecha.localeCompare(b.movimiento.fecha) || a.movimiento.hora.getTime() - b.movimiento.hora.getTime())
    .map(({ movimiento, efecto }) => {
      saldo += efecto
      return { ...movimiento, efecto, saldo }
    })
}

const secciones = ["reservas", "bar", "restaurante", "predio"] as const
const textoOpcional = (largo: number) =>
  z
    .string()
    .trim()
    .max(largo)
    .nullish()
    .transform((valor) => valor || null)

/// Lo que llega del formulario de carga de Tesorería.
export const pedidoDeMovimiento = z.object({
  tipo: z.enum(["INGRESO", "EGRESO", "TRANSFERENCIA", "RETIRO_SOCIO", "APORTE_SOCIO"], "Elegí qué tipo de movimiento es."),
  seccion: z.enum(secciones, "Elegí la caja."),
  cuentaId: z.number().int().positive().nullable(),
  destinoSeccion: z.enum(secciones).nullish().transform((valor) => valor ?? null),
  destinoCuentaId: z.number().int().positive().nullish().transform((valor) => valor ?? null),
  rubro: textoOpcional(40),
  concepto: textoOpcional(40),
  proveedor: textoOpcional(80),
  socio: textoOpcional(40),
  detalle: z.string().trim().max(160, "El detalle es muy largo: hasta 160 letras."),
  monto: z.number("Escribí el importe en pesos, sin puntos.").int("Escribí el importe en pesos, sin centavos.").positive("El importe tiene que ser mayor a cero.").max(500_000_000, "Ese importe es demasiado grande. Revisalo."),
  fecha: z.string(),
})
export type PedidoDeMovimiento = z.output<typeof pedidoDeMovimiento>

/// Lo que se revisa contra las listas de Configurar. Null si el movimiento se puede cargar.
export function problemaDelMovimiento(pedido: PedidoDeMovimiento, contexto: { conceptos: ConceptosDeCaja; socios: Socios; cuentasActivas: number[] }) {
  const cuentas = [pedido.cuentaId, pedido.tipo === "TRANSFERENCIA" ? pedido.destinoCuentaId : null]
  if (cuentas.some((id) => id !== null && !contexto.cuentasActivas.includes(id))) return "Esa cuenta está en pausa o no existe: elegí otra."
  if (pedido.tipo === "INGRESO" || pedido.tipo === "EGRESO") {
    if (!pedido.rubro || !pedido.concepto || !existeConcepto(contexto.conceptos, pedido.tipo, pedido.rubro, pedido.concepto)) return "Elegí un rubro y un concepto de la lista."
    if (pedido.tipo === "INGRESO" && pedido.proveedor) return "El proveedor va solo en los egresos."
    return null
  }
  if (pedido.tipo === "TRANSFERENCIA") {
    if (!pedido.destinoSeccion) return "Elegí a dónde entra la plata (Entra a)."
    if (pedido.destinoSeccion === pedido.seccion && pedido.destinoCuentaId === pedido.cuentaId) return "Elegí dos lugares distintos."
    return null
  }
  if (!pedido.socio || !contexto.socios.socios.includes(pedido.socio)) return "Elegí un socio de la lista."
  return null
}

// Cada caja la maneja su panel y la Caja Principal; Tesorería, todas.
const panelesDeCaja: Record<string, PanelId[]> = { predio: ["caja"], reservas: ["caja", "puerta"], restaurante: ["caja", "restaurante"], bar: ["caja", "bar"] }

/// Qué permisos hacen falta para anular un movimiento: uno de cada lista (cada punta de
/// una transferencia pide el de su caja). Retiros y aportes de socios, solo Tesorería.
export function permisosParaAnular(movimiento: { tipo: TipoDeMovimiento; seccion: string; destinoSeccion: string | null }): PanelId[][] {
  if (movimiento.tipo === "RETIRO_SOCIO" || movimiento.tipo === "APORTE_SOCIO") return [["tesoreria"]]
  const puntas = [...new Set([movimiento.seccion, movimiento.destinoSeccion ?? movimiento.seccion])]
  return puntas.map((seccion) => [...(panelesDeCaja[seccion] ?? panelesDeCaja.predio), "tesoreria"])
}
