import { describe, expect, it } from "vitest"

import {
  conceptosDeFabrica,
  conceptosGuardados,
  conSaldo,
  cuentaParaCobrar,
  datosDeCuenta,
  efectoEn,
  esquemaDeConceptos,
  esquemaDeSocios,
  existeConcepto,
  mensajeDeCajaInactiva,
  nombreDeCaja,
  problemaAlCerrarCaja,
  pedidoDeMovimiento,
  permisosParaAnular,
  problemaAlPausarCuenta,
  problemaDelMovimiento,
  resumenDeLugar,
  saldoInicialDe,
  saldoInicialDeCaja,
  sociosDeFabrica,
  sociosGuardados,
  type MovimientoConEfecto,
} from "@/lib/panel/tesoreria"

const movimiento = (cambios: Partial<MovimientoConEfecto> = {}): MovimientoConEfecto => ({
  tipo: "INGRESO",
  seccion: "predio",
  cuentaId: null,
  destinoSeccion: null,
  destinoCuentaId: null,
  monto: 1_000,
  anuladoEn: null,
  ...cambios,
})

describe("conceptos de caja", () => {
  it("los de fábrica son los de la maqueta y son válidos", () => {
    expect(esquemaDeConceptos.safeParse(conceptosDeFabrica).success).toBe(true)
    expect(conceptosDeFabrica.egresos.find((rubro) => rubro.nombre === "Servicios")?.conceptos).toEqual(["Luz", "Gas", "Agua", "Internet y teléfono"])
    expect(existeConcepto(conceptosDeFabrica, "INGRESO", "Ventas por sector", "Entradas (Puerta)")).toBe(true)
    expect(existeConcepto(conceptosDeFabrica, "EGRESO", "Ventas por sector", "Entradas (Puerta)")).toBe(false)
  })

  it("rechaza rubros vacíos, sin conceptos o repetidos", () => {
    const con = (egresos: { nombre: string; conceptos: string[] }[]) => esquemaDeConceptos.safeParse({ ingresos: conceptosDeFabrica.ingresos, egresos }).success
    expect(con([{ nombre: " ", conceptos: ["Luz"] }])).toBe(false)
    expect(con([{ nombre: "Servicios", conceptos: [] }])).toBe(false)
    expect(con([{ nombre: "Servicios", conceptos: ["Luz", "luz "] }])).toBe(false)
    expect(con([{ nombre: "Servicios", conceptos: ["Luz"] }, { nombre: "servicios", conceptos: ["Gas"] }])).toBe(false)
  })

  it("lo guardado que no sirve se muestra con lo de fábrica", () => {
    expect(conceptosGuardados({ ingresos: "nada" })).toEqual(conceptosDeFabrica)
    expect(sociosGuardados(undefined)).toEqual(sociosDeFabrica)
    expect(sociosGuardados({ socios: ["Ana"] })).toEqual({ socios: ["Ana"] })
    expect(esquemaDeSocios.safeParse({ socios: ["Ana", "ana"] }).success).toBe(false)
  })
})

describe("efecto de un movimiento en un lugar", () => {
  it("ingreso y aporte suman, egreso y retiro restan, en su caja y medio", () => {
    expect(efectoEn(movimiento(), { seccion: "predio", cuentaId: null })).toBe(1_000)
    expect(efectoEn(movimiento({ tipo: "APORTE_SOCIO" }), {})).toBe(1_000)
    expect(efectoEn(movimiento({ tipo: "EGRESO", cuentaId: 2 }), { cuentaId: 2 })).toBe(-1_000)
    expect(efectoEn(movimiento({ tipo: "RETIRO_SOCIO" }), { seccion: "predio" })).toBe(-1_000)
    expect(efectoEn(movimiento({ cuentaId: 2 }), { cuentaId: null })).toBe(0)
    expect(efectoEn(movimiento(), { seccion: "bar" })).toBe(0)
  })

  it("una transferencia sale de un lugar y entra en otro, y en total no cambia nada", () => {
    const pase = movimiento({ tipo: "TRANSFERENCIA", seccion: "reservas", cuentaId: null, destinoSeccion: "predio", destinoCuentaId: 1 })
    expect(efectoEn(pase, { seccion: "reservas", cuentaId: null })).toBe(-1_000)
    expect(efectoEn(pase, { seccion: "predio", cuentaId: 1 })).toBe(1_000)
    expect(efectoEn(pase, { cuentaId: 1 })).toBe(1_000)
    expect(efectoEn(pase, {})).toBe(0)
  })

  it("lo anulado no cuenta", () => {
    expect(efectoEn(movimiento({ anuladoEn: new Date() }), {})).toBe(0)
  })
})

describe("cuentas y cajas", () => {
  const cuentas = [
    { id: 1, activa: true, paraCobrar: false },
    { id: 2, activa: true, paraCobrar: true },
    { id: 3, activa: false, paraCobrar: false },
  ]

  it("se cobra en la marcada para cobrar; si no hay, en la primera activa", () => {
    expect(cuentaParaCobrar(cuentas)).toBe(2)
    expect(cuentaParaCobrar([{ id: 1, activa: true, paraCobrar: false }])).toBe(1)
    expect(cuentaParaCobrar([{ id: 3, activa: false, paraCobrar: true }])).toBeNull()
  })

  it("la cuenta para cobrar no se pausa hasta elegir otra", () => {
    expect(problemaAlPausarCuenta(2, cuentas)).toMatch(/para cobrar/)
    expect(problemaAlPausarCuenta(1, cuentas)).toBeNull()
  })

  it("una caja se cierra solo con el efectivo en cero, y la Principal no se cierra", () => {
    expect(problemaAlCerrarCaja("bar", 500)).toMatch(/efectivo/)
    expect(problemaAlCerrarCaja("bar", 0)).toBeNull()
    expect(problemaAlCerrarCaja("predio", 0)).toMatch(/Principal/)
  })
})

describe("datos de una cuenta", () => {
  const cuenta = { nombre: "Banco Provincia", tipo: "BANCO" as const, alias: "LAGO.CANDELARIA.BP", cbu: "", saldoInicial: 0 }

  it("acepta una cuenta sin CBU y rechaza un CBU que no tiene 22 números", () => {
    expect(datosDeCuenta.safeParse(cuenta).success).toBe(true)
    expect(datosDeCuenta.safeParse({ ...cuenta, cbu: "0140 1234" }).success).toBe(false)
    expect(datosDeCuenta.safeParse({ ...cuenta, cbu: "0".repeat(22) }).success).toBe(true)
    expect(datosDeCuenta.safeParse({ ...cuenta, nombre: "" }).success).toBe(false)
    expect(datosDeCuenta.safeParse({ ...cuenta, saldoInicial: 10.5 }).success).toBe(false)
  })

  it("el efectivo inicial de una caja no es negativo", () => {
    expect(saldoInicialDeCaja.safeParse(-1).success).toBe(false)
    expect(saldoInicialDeCaja.safeParse(60_000).success).toBe(true)
  })
})

describe("caja en pausa o cerrada", () => {
  it("no deja cobrar ni cargar, y dice qué caja y cómo se destraba", () => {
    expect(nombreDeCaja("reservas")).toBe("Caja Puerta")
    expect(nombreDeCaja("predio")).toBe("Caja Principal")
    expect(mensajeDeCajaInactiva("bar", "ACTIVA", "cobrar")).toBeNull()
    expect(mensajeDeCajaInactiva("reservas", "PAUSA", "cobrar")).toBe("La Caja Puerta está en pausa: no se puede cobrar hasta que vuelva a estar activa (Tesorería → Configurar).")
    expect(mensajeDeCajaInactiva("restaurante", "CERRADA", "anular el cobro")).toBe("La Caja Restaurante está cerrada: no se puede anular el cobro hasta que vuelva a estar activa (Tesorería → Configurar).")
  })
})

describe("resumen de un lugar en un período", () => {
  const mov = (fecha: string, cambios: Partial<MovimientoConEfecto>) => ({ ...movimiento(cambios), fecha })
  const lista = [
    mov("2026-11-30", { tipo: "INGRESO", monto: 500 }), // antes del período: va al saldo inicial
    mov("2026-12-01", { tipo: "INGRESO", monto: 1_000 }),
    mov("2026-12-01", { tipo: "EGRESO", monto: 300 }),
    mov("2026-12-02", { tipo: "RETIRO_SOCIO", monto: 200 }),
    mov("2026-12-02", { tipo: "APORTE_SOCIO", monto: 50 }),
    mov("2026-12-02", { tipo: "TRANSFERENCIA", monto: 100, destinoSeccion: "predio", destinoCuentaId: 1 }),
    mov("2026-12-02", { tipo: "EGRESO", monto: 999, anuladoEn: new Date() }),
    mov("2026-12-05", { tipo: "INGRESO", monto: 7_000 }), // después: no cuenta
  ]

  it("separa ingresos, egresos, socios y transferencias, y cierra con el saldo final", () => {
    expect(resumenDeLugar(lista, { seccion: "predio", cuentaId: null }, "2026-12-01", "2026-12-03", 10_000)).toEqual({
      inicial: 10_500,
      ingresos: 1_000,
      egresos: 300,
      socios: -150,
      transferencias: -100,
      final: 10_950,
    })
    expect(resumenDeLugar(lista, { cuentaId: 1 }, "2026-12-01", "2026-12-03", 0)).toMatchObject({ transferencias: 100, final: 100 })
  })

  it("el saldo inicial de una caja es su efectivo; el de las cuentas va a la Principal", () => {
    const cajas = [
      { seccion: "predio", saldoInicial: 850_000 },
      { seccion: "reservas", saldoInicial: 60_000 },
    ]
    const cuentas = [
      { id: 1, saldoInicial: 2_340_000 },
      { id: 2, saldoInicial: 860_000 },
    ]
    expect(saldoInicialDe({ seccion: "reservas", cuentaId: null }, cajas, cuentas)).toBe(60_000)
    expect(saldoInicialDe({ cuentaId: null }, cajas, cuentas)).toBe(910_000)
    expect(saldoInicialDe({ cuentaId: 2 }, cajas, cuentas)).toBe(860_000)
    expect(saldoInicialDe({ seccion: "reservas", cuentaId: 2 }, cajas, cuentas)).toBe(0)
    expect(saldoInicialDe({ seccion: "predio" }, cajas, cuentas)).toBe(4_050_000)
    expect(saldoInicialDe({}, cajas, cuentas)).toBe(4_110_000)
  })

  it("una cuenta lleva el saldo renglón por renglón, del más viejo al más nuevo", () => {
    const enCuenta = [
      { ...mov("2026-12-02", { tipo: "EGRESO", monto: 300, cuentaId: 1 }), clave: "b", hora: new Date("2026-12-02T15:00:00Z") },
      { ...mov("2026-12-01", { tipo: "INGRESO", monto: 1_000, cuentaId: 1 }), clave: "a", hora: new Date("2026-12-01T12:00:00Z") },
      { ...mov("2026-12-01", { tipo: "INGRESO", monto: 5, cuentaId: 2 }), clave: "x", hora: new Date("2026-12-01T12:00:00Z") },
    ]
    expect(conSaldo(enCuenta, 1, 100).map((renglon) => [renglon.clave, renglon.efecto, renglon.saldo])).toEqual([
      ["a", 1_000, 1_100],
      ["b", -300, 800],
    ])
  })
})

describe("cargar un movimiento en Tesorería", () => {
  const contexto = { conceptos: conceptosDeFabrica, socios: sociosDeFabrica, cuentasActivas: [1, 2] }
  const pedido = (cambios: Record<string, unknown> = {}) =>
    pedidoDeMovimiento.parse({ tipo: "EGRESO", seccion: "predio", cuentaId: null, rubro: "Servicios", concepto: "Luz", detalle: "Edesur noviembre", monto: 186_400, fecha: "2026-12-02", ...cambios })

  it("un egreso con rubro y concepto de la lista pasa; con uno que no existe, no", () => {
    expect(problemaDelMovimiento(pedido(), contexto)).toBeNull()
    expect(problemaDelMovimiento(pedido({ concepto: "Teléfono satelital" }), contexto)).toMatch(/concepto/)
    expect(problemaDelMovimiento(pedido({ tipo: "INGRESO" }), contexto)).toMatch(/concepto/)
  })

  it("el proveedor es solo de los egresos", () => {
    expect(problemaDelMovimiento(pedido({ proveedor: "Edesur" }), contexto)).toBeNull()
    expect(problemaDelMovimiento(pedido({ tipo: "INGRESO", rubro: "Otros ingresos", concepto: "Varios", proveedor: "Edesur" }), contexto)).toMatch(/proveedor/)
  })

  it("retiros y aportes van con un socio de la lista", () => {
    expect(problemaDelMovimiento(pedido({ tipo: "RETIRO_SOCIO", rubro: null, concepto: null, socio: "Guillermo" }), contexto)).toBeNull()
    expect(problemaDelMovimiento(pedido({ tipo: "APORTE_SOCIO", rubro: null, concepto: null, socio: "Pedro" }), contexto)).toMatch(/socio/)
  })

  it("una transferencia va entre dos lugares distintos y no lleva rubro", () => {
    const pase = { tipo: "TRANSFERENCIA", rubro: null, concepto: null, seccion: "reservas", cuentaId: null }
    expect(problemaDelMovimiento(pedido({ ...pase, destinoSeccion: "predio", destinoCuentaId: 1 }), contexto)).toBeNull()
    expect(problemaDelMovimiento(pedido({ ...pase, destinoSeccion: "reservas", destinoCuentaId: null }), contexto)).toBe("Elegí dos lugares distintos.")
    expect(problemaDelMovimiento(pedido(pase), contexto)).toMatch(/Entra a/)
  })

  it("no se usa una cuenta en pausa", () => {
    expect(problemaDelMovimiento(pedido({ cuentaId: 3 }), contexto)).toMatch(/pausa/)
  })

  it("el monto es en pesos enteros y mayor a cero", () => {
    expect(pedidoDeMovimiento.safeParse({ ...pedido(), monto: 0 }).success).toBe(false)
    expect(pedidoDeMovimiento.safeParse({ ...pedido(), monto: 10.5 }).success).toBe(false)
  })
})

describe("quién puede anular un movimiento", () => {
  it("cada punta pide el permiso de su caja; Tesorería puede todas", () => {
    expect(permisosParaAnular({ tipo: "EGRESO", seccion: "bar", destinoSeccion: null })).toEqual([["caja", "bar", "tesoreria"]])
    expect(permisosParaAnular({ tipo: "TRANSFERENCIA", seccion: "bar", destinoSeccion: "bar" })).toEqual([["caja", "bar", "tesoreria"]])
    expect(permisosParaAnular({ tipo: "TRANSFERENCIA", seccion: "bar", destinoSeccion: "predio" })).toEqual([
      ["caja", "bar", "tesoreria"],
      ["caja", "tesoreria"],
    ])
  })

  it("retiros y aportes de socios, solo Tesorería", () => {
    expect(permisosParaAnular({ tipo: "RETIRO_SOCIO", seccion: "reservas", destinoSeccion: null })).toEqual([["tesoreria"]])
  })
})
