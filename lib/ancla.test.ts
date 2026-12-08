import { describe, expect, it } from "vitest"

import { anclaDe } from "./ancla"

describe("anclaDe", () => {
  it("pasa a minúsculas, sin tildes y con guiones", () => {
    expect(anclaDe("Clases de Nado en Aguas Abiertas")).toBe("clases-de-nado-en-aguas-abiertas")
    expect(anclaDe("Péndulo  y Tirolesa!")).toBe("pendulo-y-tirolesa")
  })
})
