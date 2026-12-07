import { describe, expect, it } from "vitest"

import { direccionPostal } from "@/components/datos-estructurados"
import { direccion } from "@/lib/site"

describe("datos estructurados", () => {
  it("la dirección postal lleva la calle y la localidad", () => {
    expect(direccionPostal).toMatchObject({
      "@type": "PostalAddress",
      streetAddress: "Blas Parera 6100",
      addressLocality: "Tristán Suárez",
      addressRegion: "Buenos Aires",
      addressCountry: "AR",
    })
  })

  it("la dirección que se muestra no cambia", () => {
    expect(direccion).toBe("Blas Parera 6100, Tristán Suárez")
  })
})
