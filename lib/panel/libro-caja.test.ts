import { describe, expect, it } from "vitest"

import { cajonDe, cobroPropuesto, deudaDe, ingresosPorSeccion, renglonesDeMovimiento, totalesPorCajon } from "@/lib/panel/libro-caja"

const movimiento = {
  id: 1,
  fecha: "2026-10-07",
  rubro: null,
  concepto: null,
  detalle: "Depósito",
  monto: 50_000,
  registradoPor: "Ana",
  creadoEn: new Date(),
  anuladoEn: null,
  cuentaId: null,
  destinoSeccion: null,
  destinoCuentaId: null,
}

describe("cajones", () => {
  it("el efectivo va al mostrador y el resto al banco", () => {
    expect(cajonDe("EFECTIVO")).toBe("EFECTIVO")
    expect(cajonDe("TRANSFERENCIA")).toBe("BANCO")
    expect(cajonDe("DEBITO")).toBe("BANCO")
  })

  it("una transferencia sale de un cajón y entra al otro", () => {
    const renglones = renglonesDeMovimiento({ ...movimiento, tipo: "TRANSFERENCIA", destinoSeccion: "predio", destinoCuentaId: 1 })
    expect(renglones.map((renglon) => [renglon.cajon, renglon.sentido])).toEqual([
      ["EFECTIVO", "egreso"],
      ["BANCO", "ingreso"],
    ])
    expect(totalesPorCajon(renglones)).toEqual({ EFECTIVO: { ingreso: 0, egreso: 50_000 }, BANCO: { ingreso: 50_000, egreso: 0 } })
  })

  it("ingresos y egresos manuales quedan en su cajón", () => {
    const renglones = [
      ...renglonesDeMovimiento({ ...movimiento, tipo: "EGRESO", monto: 8_000 }),
      ...renglonesDeMovimiento({ ...movimiento, id: 2, tipo: "INGRESO", cuentaId: 1, monto: 3_000 }),
      ...renglonesDeMovimiento({ ...movimiento, id: 3, tipo: "EGRESO", monto: 9_999, anuladoEn: new Date() }),
    ]
    expect(totalesPorCajon(renglones)).toEqual({ EFECTIVO: { ingreso: 0, egreso: 8_000 }, BANCO: { ingreso: 3_000, egreso: 0 } })
  })

  it("un anulado se sigue viendo con quién, cuándo y por qué, pero no suma", () => {
    const en = new Date("2026-10-07T15:05:00Z")
    const [anulado] = renglonesDeMovimiento({ ...movimiento, tipo: "EGRESO", anuladoEn: en, anuladoPor: "Roberto", motivoAnulacion: "Lo cargué dos veces" })
    expect(anulado).toMatchObject({ origen: "movimiento", anulacion: { en, por: "Roberto", motivo: "Lo cargué dos veces" } })
    expect(totalesPorCajon([anulado])).toEqual({ EFECTIVO: { ingreso: 0, egreso: 0 }, BANCO: { ingreso: 0, egreso: 0 } })
    expect(ingresosPorSeccion([anulado]).predio.EFECTIVO).toBe(0)
  })

  it("una transferencia a otra caja entra en esa caja; retiros y aportes de socios salen y entran", () => {
    const pase = renglonesDeMovimiento({ ...movimiento, tipo: "TRANSFERENCIA", seccion: "reservas", destinoSeccion: "predio" })
    expect(pase.map((renglon) => [renglon.seccion, renglon.cajon, renglon.sentido])).toEqual([
      ["reservas", "EFECTIVO", "egreso"],
      ["predio", "EFECTIVO", "ingreso"],
    ])
    expect(renglonesDeMovimiento({ ...movimiento, tipo: "RETIRO_SOCIO" })[0].sentido).toBe("egreso")
    expect(renglonesDeMovimiento({ ...movimiento, tipo: "APORTE_SOCIO", concepto: "Sueldos" })[0]).toMatchObject({ sentido: "ingreso", concepto: "Sueldos · Depósito" })
  })
})

describe("regla del descuento", () => {
  it("sin pagos: en efectivo sin el recargo de transferencia, por banco a precio de lista", () => {
    expect(deudaDe(110_000, [])).toEqual({ saldo: 110_000, efectivo: 100_000, pierdeDescuento: false })
    expect(cobroPropuesto(110_000, [], "EFECTIVO")).toEqual({ importe: 100_000, descuento: 10_000 })
    expect(cobroPropuesto(110_000, [], "TRANSFERENCIA")).toEqual({ importe: 110_000, descuento: 0 })
  })

  it("una seña en efectivo mantiene el descuento sobre el total", () => {
    const pagos = [{ importe: 40_000, descuento: 0, forma: "EFECTIVO" as const }]
    expect(deudaDe(110_000, pagos)).toEqual({ saldo: 70_000, efectivo: 60_000, pierdeDescuento: false })
    expect(cobroPropuesto(110_000, pagos, "EFECTIVO")).toEqual({ importe: 60_000, descuento: 10_000 })
  })

  it("si una parte entró por banco, se pierde el descuento", () => {
    const pagos = [{ importe: 30_000, descuento: 0, forma: "TRANSFERENCIA" as const }]
    expect(deudaDe(100_000, pagos)).toEqual({ saldo: 70_000, efectivo: 70_000, pierdeDescuento: true })
    expect(cobroPropuesto(100_000, pagos, "EFECTIVO")).toEqual({ importe: 70_000, descuento: 0 })
  })

  it("pagada en efectivo con descuento, no debe nada", () => {
    const pagos = [{ importe: 90_000, descuento: 10_000, forma: "EFECTIVO" as const }]
    expect(deudaDe(100_000, pagos)).toEqual({ saldo: 0, efectivo: 0, pierdeDescuento: false })
  })
})

describe("ingresos por sección", () => {
  it("separa reservas, locales y predio, con los pases restando y sumando", () => {
    const tabla = ingresosPorSeccion([
      { seccion: "reservas", cajon: "EFECTIVO", sentido: "ingreso", monto: 90_000 },
      { seccion: "restaurante", cajon: "BANCO", sentido: "ingreso", monto: 29_000 },
      { seccion: "bar", cajon: "EFECTIVO", sentido: "ingreso", monto: 5_000 },
      { seccion: "predio", cajon: "EFECTIVO", sentido: "egreso", monto: 8_000 },
    ])
    expect(tabla).toEqual({
      reservas: { EFECTIVO: 90_000, BANCO: 0 },
      restaurante: { EFECTIVO: 0, BANCO: 29_000 },
      bar: { EFECTIVO: 5_000, BANCO: 0 },
      predio: { EFECTIVO: -8_000, BANCO: 0 },
    })
  })
})
