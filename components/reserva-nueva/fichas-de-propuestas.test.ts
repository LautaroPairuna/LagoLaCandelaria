import { describe, expect, it } from "vitest"

import { fichaDeLaPropuesta, fotosDeLaPropuesta } from "@/components/reserva-nueva/fichas-de-propuestas"
import { getStay } from "@/lib/categories"
import { deportes } from "@/lib/deportes"
import { esFotoDeMuestra } from "@/lib/fotos"

const principal = { src: "/covers/lago.jpg", alt: "Kayak en el lago." }

describe("fichas de las tarjetas de propuestas", () => {
  it("cada tarjeta lleva a una ficha que existe", () => {
    expect(fichaDeLaPropuesta.familia).toBe("/estadia/pasar-el-dia")
    expect(fichaDeLaPropuesta.estudiantil).toBe("/estadia/campamento")
    expect(fichaDeLaPropuesta.aventura).toBe("/deportes")
    expect(fichaDeLaPropuesta.bungalows).toBe("/estadia/bungalows")
    for (const href of Object.values(fichaDeLaPropuesta)) {
      if (href.startsWith("/estadia/")) expect(getStay(href.replace("/estadia/", ""))).toBeDefined()
    }
  })

  it("la foto elegida en el panel va primero y las demás no se repiten", () => {
    for (const id of ["familia", "estudiantil", "aventura", "bungalows"] as const) {
      const fotos = fotosDeLaPropuesta(id, principal)
      expect(fotos[0]).toEqual(principal)
      expect(new Set(fotos.map((foto) => foto.src)).size).toBe(fotos.length)
      expect(fotos.length).toBeGreaterThanOrEqual(2)
      expect(fotos.length).toBeLessThanOrEqual(4)
    }
  })

  it("los deportes muestran una foto de cada deporte", () => {
    const srcs = fotosDeLaPropuesta("aventura", principal).map((foto) => foto.src)
    expect(srcs).toContain(deportes[0].fotos[0].src)
  })

  it("no rotan fotos de banco de imágenes", () => {
    for (const id of ["familia", "estudiantil", "aventura", "bungalows"] as const) {
      const fotos = fotosDeLaPropuesta(id, principal)
      expect(fotos.filter((foto) => esFotoDeMuestra(foto.src))).toEqual([])
    }
  })
})
