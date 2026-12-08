import { describe, expect, it } from "vitest"
import { categories, getCategory } from "./categories"
import { fichasDeInstalaciones } from "./site"

describe("ficha Gazebos y palapas", () => {
  it("existe con sus dos subactividades y fotos reales", () => {
    const ficha = getCategory("gazebos")
    expect(ficha?.title).toBe("Gazebos y palapas")
    expect(ficha?.summary).toBe("Sombra junto a la pileta y la playa.")
    expect(ficha?.subactivities.map((s) => s.slug)).toEqual(["gazebos", "palapas-de-sombra"])
    const fotos = [ficha!.banner, ...ficha!.subactivities.flatMap((s) => s.photos)]
    for (const foto of fotos) {
      expect(foto.src).toMatch(/^\/(activities|covers)\/.+\.jpg$/)
      expect(foto.src).not.toBe("/lago.jpg")
      expect(foto.alt.length).toBeGreaterThan(10)
    }
  })

  it("va en las instalaciones justo despues de parrillas", () => {
    const slugs = fichasDeInstalaciones.map((f) => f.slug)
    expect(slugs.indexOf("gazebos")).toBe(slugs.indexOf("parrillas") + 1)
  })

  it("va en el listado de categorias junto a parrillas", () => {
    const slugs = categories.map((c) => c.slug)
    expect(slugs.indexOf("gazebos")).toBe(slugs.indexOf("parrillas") + 1)
  })

  it("no altera la ficha de parrillas", () => {
    expect(getCategory("parrillas")?.subactivities.map((s) => s.slug)).toEqual([
      "parrillas",
      "palapas",
      "parrilla-de-bungalow",
    ])
  })
})
