import { describe, expect, it } from "vitest"

import { datosDeTarea, datosDeVencimiento, estadoDeVencimiento, siguienteEstado } from "@/lib/panel/mantenimiento"

describe("mantenimiento", () => {
  it("un vencimiento a 30 días o menos avisa, más lejos está al día y uno pasado está vencido", () => {
    expect(estadoDeVencimiento("2026-12-06", "2026-12-01")).toEqual({ texto: "Faltan 5 días", aviso: true, vencido: false })
    expect(estadoDeVencimiento("2026-12-02", "2026-12-01")).toEqual({ texto: "Falta 1 día", aviso: true, vencido: false })
    expect(estadoDeVencimiento("2026-12-01", "2026-12-01")).toEqual({ texto: "Vence hoy", aviso: true, vencido: false })
    expect(estadoDeVencimiento("2026-12-31", "2026-12-01")).toEqual({ texto: "Faltan 30 días", aviso: true, vencido: false })
    expect(estadoDeVencimiento("2027-01-01", "2026-12-01")).toEqual({ texto: "Al día", aviso: false, vencido: false })
    expect(estadoDeVencimiento("2026-11-28", "2026-12-01")).toEqual({ texto: "Venció hace 3 días", aviso: true, vencido: true })
  })

  it("el estado de una tarea avanza de pendiente a en curso a hecho y vuelve a pendiente", () => {
    expect(siguienteEstado("PENDIENTE")).toBe("EN_CURSO")
    expect(siguienteEstado("EN_CURSO")).toBe("HECHO")
    expect(siguienteEstado("HECHO")).toBe("PENDIENTE")
  })

  it("valida la tarea y el vencimiento", () => {
    expect(datosDeTarea.safeParse({ tarea: "Pintar la pileta", lugar: "Pileta", prioridad: "ALTA", aCargo: "Roberto" }).success).toBe(true)
    expect(datosDeTarea.safeParse({ tarea: "", lugar: "Pileta", prioridad: "ALTA", aCargo: "" }).success).toBe(false)
    expect(datosDeTarea.safeParse({ tarea: "Algo", lugar: "", prioridad: "URGENTE", aCargo: "" }).success).toBe(false)
    expect(datosDeVencimiento.safeParse({ nombre: "Matafuegos", vence: "2026-12-12" }).success).toBe(true)
    expect(datosDeVencimiento.safeParse({ nombre: "Matafuegos", vence: "2026-02-30" }).success).toBe(false)
  })
})
