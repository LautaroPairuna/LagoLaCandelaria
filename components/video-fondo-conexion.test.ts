import { describe, expect, it } from "vitest"

import { debeCargarElVideo } from "./video-fondo-conexion"

describe("debeCargarElVideo", () => {
  it("carga con 4g o sin información de conexión", () => {
    expect(debeCargarElVideo({ reducirMovimiento: false, conexion: { effectiveType: "4g" } })).toBe(true)
    expect(debeCargarElVideo({ reducirMovimiento: false, conexion: undefined })).toBe(true)
  })
  it("no carga con ahorro de datos", () => {
    expect(debeCargarElVideo({ reducirMovimiento: false, conexion: { saveData: true, effectiveType: "4g" } })).toBe(false)
  })
  it.each(["slow-2g", "2g", "3g"])("no carga con %s", (effectiveType) => {
    expect(debeCargarElVideo({ reducirMovimiento: false, conexion: { effectiveType } })).toBe(false)
  })
  it("no carga con movimiento reducido", () => {
    expect(debeCargarElVideo({ reducirMovimiento: true, conexion: { effectiveType: "4g" } })).toBe(false)
  })
})
