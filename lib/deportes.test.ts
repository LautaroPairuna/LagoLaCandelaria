import { describe, expect, it } from "vitest"

import { deportes, etiquetaDeModalidad, getDeporte } from "@/lib/deportes"
import { enlaceDeReserva } from "@/lib/propuestas"

describe("deportes", () => {
  it("son cuatro, con los slugs de las fichas", () => {
    expect(deportes.map((deporte) => deporte.slug)).toEqual(["nado", "trekking", "escalada", "kayak"])
    expect(getDeporte("kayak")?.nombre).toBe("Kayak")
    expect(getDeporte("inexistente")).toBeUndefined()
  })

  it("cada deporte tiene cuatro modalidades, fotos y el chip de días", () => {
    for (const deporte of deportes) {
      expect(deporte.modalidades).toHaveLength(4)
      expect(deporte.fotos.length).toBeGreaterThan(0)
      expect(deporte.chip).toBe("Sábados, domingos y feriados")
    }
  })

  it("el nado reserva el flujo de nado y el resto el de actividades", () => {
    expect(getDeporte("nado")?.reserva).toBe(enlaceDeReserva("aventura", "nado"))
    for (const slug of ["trekking", "escalada", "kayak"]) {
      expect(getDeporte(slug)?.reserva).toBe(enlaceDeReserva("aventura", "actividades"))
    }
  })

  it("los botones: las dos primeras consultan días y horarios, las dos últimas escriben", () => {
    expect([0, 1, 2, 3].map(etiquetaDeModalidad)).toEqual([
      "Consultar días y horarios",
      "Consultar días y horarios",
      "Escribinos",
      "Escribinos",
    ])
  })
})
