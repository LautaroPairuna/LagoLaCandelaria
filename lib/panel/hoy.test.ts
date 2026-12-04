import { describe, expect, it } from "vitest"

import { llegadasPorPropuesta } from "@/lib/panel/hoy"

const llegada = (modulo: string, total: number, adentro = 0, salieron = 0) => ({ modulo, total, adentro, salieron }) as Parameters<typeof llegadasPorPropuesta>[0][number]

describe("llegadasPorPropuesta", () => {
  it("agrupa por propuesta como la web, suma el total sin el restaurante y lo deja aparte", () => {
    const resumen = llegadasPorPropuesta([
      llegada("FINDE_FAMILIA", 6, 4),
      llegada("FINDE_FAMILIA", 4, 0, 4),
      llegada("CAMPAMENTO", 40, 40),
      llegada("NADO", 3),
      llegada("BUNGALOW", 2, 2),
      llegada("RESTAURANTE", 5, 1),
    ])
    expect(resumen.filas).toEqual([
      { id: "familia", nombre: "Finde en familia", vienen: 10, llegaron: 8 },
      { id: "estudiantil", nombre: "Propuesta estudiantil", vienen: 40, llegaron: 40 },
      { id: "aventura", nombre: "Deportes en la naturaleza", vienen: 3, llegaron: 0 },
      { id: "bungalows", nombre: "Bungalows", vienen: 2, llegaron: 2 },
    ])
    expect(resumen.total).toEqual({ vienen: 55, llegaron: 50 })
    expect(resumen.restaurante).toEqual({ vienen: 5, llegaron: 1 })
  })

  it("sin llegadas deja todo en cero", () => {
    const resumen = llegadasPorPropuesta([])
    expect(resumen.total).toEqual({ vienen: 0, llegaron: 0 })
    expect(resumen.filas.every((fila) => fila.vienen === 0)).toBe(true)
  })
})
