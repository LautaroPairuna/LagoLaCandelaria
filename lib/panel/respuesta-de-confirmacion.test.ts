import { describe, expect, it } from "vitest"

import { puedeResponder } from "@/lib/panel/respuesta-de-confirmacion"

describe("respuesta al pedido de confirmación", () => {
  it("solo Clientes anota que confirmó o vuelve a sin respuesta, pero no cancela", () => {
    expect(puedeResponder("clientes", "CONFIRMO")).toBe(true)
    expect(puedeResponder("clientes", "SIN_RESPUESTA")).toBe(true)
    expect(puedeResponder("clientes", "CANCELO")).toBe(false)
  })

  it("con Reservas o Dirección también cancela", () => {
    expect(puedeResponder("reservas", "CANCELO")).toBe(true)
    expect(puedeResponder("clientes,reservas", "CANCELO")).toBe(true)
    expect(puedeResponder("admin", "CANCELO")).toBe(true)
  })

  it("sin Clientes ni Reservas no responde nada", () => {
    expect(puedeResponder("puerta", "CONFIRMO")).toBe(false)
    expect(puedeResponder("bar", "CANCELO")).toBe(false)
    expect(puedeResponder(null, "CONFIRMO")).toBe(false)
  })
})
