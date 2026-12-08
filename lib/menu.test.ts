import { describe, expect, it } from "vitest"

import { categories, reserveHref, stays } from "@/lib/categories"
import { fotosDeTarjeta } from "@/lib/contenido/fichas"
import { registro } from "@/lib/contenido/registro"
import { esFotoDeMuestra } from "@/lib/fotos"
import { destinoDeVisitaVieja, enlaceDeReserva } from "@/lib/propuestas"
import { fichasDeInstalaciones, nav, slugsDeActividades } from "@/lib/site"

describe("menú del sitio", () => {
  it("lleva las páginas en el orden pedido", () => {
    expect(nav.map((item) => item.label)).toEqual(["Propuestas", "Actividades", "Instalaciones", "Nosotros", "El lugar", "Contacto", "Ver mi reserva"])
    expect(nav.map((item) => item.href)).toEqual(["/propuestas", "/actividades", "/instalaciones", "/nosotros", "/el-lugar", "/contacto", "/mi-reserva"])
  })

  it("separa las actividades de las instalaciones con fichas que existen", () => {
    const slugsDeCategorias = categories.map((item) => item.slug)
    const slugsDeEstadias = stays.map((item) => item.slug)
    expect(slugsDeActividades).toEqual(["lago", "parque-aereo", "playa", "canchas"])
    for (const slug of slugsDeActividades) expect(slugsDeCategorias).toContain(slug)
    expect(fichasDeInstalaciones).toEqual([
      { tipo: "categoria", slug: "parrillas" },
      { tipo: "categoria", slug: "gazebos" },
      { tipo: "categoria", slug: "playa" },
      { tipo: "estadia", slug: "bungalows" },
      { tipo: "categoria", slug: "bar" },
    ])
    for (const ficha of fichasDeInstalaciones) expect(ficha.tipo === "categoria" ? slugsDeCategorias : slugsDeEstadias).toContain(ficha.slug)
  })
})

describe("enlaces a la reserva", () => {
  it("van a Propuestas con la propuesta y la opción en la URL", () => {
    expect(enlaceDeReserva()).toBe("/propuestas")
    expect(enlaceDeReserva("bungalows")).toBe("/propuestas?propuesta=bungalows")
    expect(enlaceDeReserva("estudiantil", "jornada-1")).toBe("/propuestas?propuesta=estudiantil&opcion=jornada-1")
  })

  it("mantienen los enlaces viejos por tipo de visita", () => {
    expect(destinoDeVisitaVieja("campamento")).toBe("/propuestas?propuesta=estudiantil&opcion=campamento")
    expect(destinoDeVisitaVieja("familia")).toBe("/propuestas?propuesta=familia")
    expect(destinoDeVisitaVieja("otra")).toBeNull()
  })

  it("las fichas reservan desde Propuestas", () => {
    expect(reserveHref({ reserve: { visita: "bungalows", intereses: [] } })).toBe("/propuestas?propuesta=bungalows")
    expect(reserveHref({ reserve: { intereses: ["kayak"] } })).toBe("/propuestas?propuesta=aventura")
    expect(reserveHref({})).toBe("/propuestas")
  })

  it("el panel muestra dónde se ve cada sección sin anclas de la portada vieja", () => {
    for (const definicion of registro) {
      expect(definicion.dondeSeVe, definicion.clave).toMatch(/^\//)
      expect(definicion.dondeSeVe, definicion.clave).not.toContain("#")
    }
  })
})

describe("fotos de las tarjetas", () => {
  it("reconoce las fotos de muestra que no son del predio", () => {
    for (const src of ["/lago.jpg", "/parque.jpg", "/playa.jpg", "/bungalow.jpg", "/canchas.jpg", "/parrilla.jpg"]) expect(esFotoDeMuestra(src), src).toBe(true)
    expect(esFotoDeMuestra("/covers/lago.jpg")).toBe(false)
  })

  it("arma hasta 4 fotos por tarjeta: la portada y una por actividad, sin repetir ni usar las de muestra", () => {
    for (const ficha of [...categories, ...stays]) {
      const fotos = fotosDeTarjeta(ficha)
      expect(fotos[0], ficha.slug).toEqual(ficha.banner)
      expect(fotos.length, ficha.slug).toBeLessThanOrEqual(4)
      expect(new Set(fotos.map((foto) => foto.src)).size, ficha.slug).toBe(fotos.length)
      for (const foto of fotos.slice(1)) expect(esFotoDeMuestra(foto.src), `${ficha.slug} ${foto.src}`).toBe(false)
    }
    expect(fotosDeTarjeta(categories.find((item) => item.slug === "parque-aereo")!).length).toBeGreaterThan(1)
  })

  it("completa hasta 4 con otras fotos de las actividades cuando la primera pasada no alcanza", () => {
    const foto = (src: string) => ({ src, alt: "" })
    const base = categories[0]
    const ficha = {
      ...base,
      banner: foto("/a/banner.jpg"),
      subactivities: [
        { ...base.subactivities[0], photos: [foto("/a/1.jpg"), foto("/a/2.jpg"), foto("/lago.jpg"), foto("/a/3.jpg"), foto("/a/4.jpg")] },
      ],
    }
    const fotos = fotosDeTarjeta(ficha)
    expect(fotos.map((item) => item.src)).toEqual(["/a/banner.jpg", "/a/1.jpg", "/a/2.jpg", "/a/3.jpg"])
  })
})

