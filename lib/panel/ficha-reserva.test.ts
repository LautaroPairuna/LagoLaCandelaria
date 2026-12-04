import { describe, expect, it } from "vitest"

import { panelesDeLaFicha, permisosDeFicha } from "@/lib/panel/ficha-reserva"
import { puedeVer } from "@/lib/panel/roles"

describe("ficha de la reserva según los permisos", () => {
  it("Clientes y WhatsApp puede abrirla, en modo lectura", () => {
    expect(panelesDeLaFicha.some((panel) => puedeVer("clientes", panel))).toBe(true)
    expect(permisosDeFicha("clientes")).toEqual({
      veReservas: false,
      veClientes: true,
      marcaIngresos: false,
      anulaCobros: false,
      escribeWhatsapp: true,
      volver: { href: "/panel/clientes", texto: "Volver a Clientes" },
    })
  })

  it("un sector sin relación con reservas no la abre", () => {
    expect(panelesDeLaFicha.some((panel) => puedeVer("bar", panel))).toBe(false)
    expect(panelesDeLaFicha.some((panel) => puedeVer("tesoreria", panel))).toBe(false)
  })

  it("Puerta, Caja, Reservas y Dirección siguen como antes", () => {
    expect(permisosDeFicha("puerta")).toMatchObject({ marcaIngresos: true, anulaCobros: true, escribeWhatsapp: true, veReservas: false, volver: { href: "/panel/puerta" } })
    expect(permisosDeFicha("caja")).toMatchObject({ marcaIngresos: false, anulaCobros: true, escribeWhatsapp: false, veReservas: false, volver: { href: "/panel/caja" } })
    expect(permisosDeFicha("reservas")).toMatchObject({ veReservas: true, marcaIngresos: true, anulaCobros: true, escribeWhatsapp: true, volver: { href: "/panel/puerta" } })
    expect(permisosDeFicha("admin")).toMatchObject({ veReservas: true, veClientes: true, marcaIngresos: true, anulaCobros: true, escribeWhatsapp: true })
  })

  it("con Clientes y Caja vuelve a la Caja y puede anular cobros", () => {
    expect(permisosDeFicha("clientes,caja")).toMatchObject({ anulaCobros: true, escribeWhatsapp: true, volver: { href: "/panel/caja" } })
  })
})
