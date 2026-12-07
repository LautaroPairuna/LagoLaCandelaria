import { describe, expect, it } from "vitest"

import sitemap from "@/app/sitemap"
import { categories, stays } from "@/lib/categories"
import { reglamentos } from "@/lib/reglamentos"
import { urlSitio } from "@/lib/url-sitio"

const urls = () => sitemap().map((entrada) => entrada.url)

describe("sitemap", () => {
  it("incluye cada reglamento", () => {
    for (const tipo of Object.keys(reglamentos)) expect(urls()).toContain(`${urlSitio}/reglamento/${tipo}`)
  })

  it("no incluye las actividades heredadas", () => {
    expect(urls().filter((url) => url.startsWith(`${urlSitio}/actividades/`))).toEqual([])
  })

  it("sigue incluyendo las páginas fijas, categorías y estadías", () => {
    expect(urls()).toContain(`${urlSitio}/`)
    expect(urls()).toContain(`${urlSitio}/contacto`)
    expect(urls()).toContain(`${urlSitio}/categorias/${categories[0].slug}`)
    expect(urls()).toContain(`${urlSitio}/estadia/${stays[0].slug}`)
  })
})
