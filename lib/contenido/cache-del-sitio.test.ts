import { beforeEach, describe, expect, it, vi } from "vitest"

// unstable_cache passes through, but remembers what it was given so the tests can check the
// tag, the time fallback and that the wrapped function itself throws when the database does.
const estado = vi.hoisted(() => ({
  cacheadas: [] as { envuelta: () => Promise<unknown>; fn: () => Promise<unknown>; claves: string[]; opciones: { tags?: string[]; revalidate?: number | false } }[],
  filas: [] as { clave: string; valor: unknown }[],
  fila: null as { valor: unknown } | null,
  ajuste: null as { valor: string } | null,
  falla: false,
  lecturasDePrecios: 0,
  consultasDeContenido: [] as unknown[],
}))

vi.mock("next/cache", () => ({
  unstable_cache: (fn: () => Promise<unknown>, claves: string[], opciones: { tags?: string[]; revalidate?: number | false }) => {
    const envuelta = () => fn()
    estado.cacheadas.push({ envuelta, fn, claves, opciones })
    return envuelta
  },
}))
vi.mock("next/server", () => ({ connection: async () => {} }))
vi.mock("@/lib/prisma", () => {
  const leer = <T>(valor: () => T) => async () => {
    if (estado.falla) throw new Error("base caída")
    return valor()
  }
  return {
    db: () => ({
      contenido: { findMany: async (consulta: unknown) => (estado.consultasDeContenido.push(consulta), leer(() => estado.filas)()), findUnique: leer(() => estado.fila) },
      ajuste: { findUnique: leer(() => (estado.lecturasDePrecios++, estado.ajuste)) },
    }),
  }
})

const { ETIQUETA_CONTENIDO, ETIQUETA_PRECIOS, ETIQUETA_PROGRAMACION } = await import("@/lib/cache-del-sitio")
const { contenidoDelSitio, programacionDelSitio } = await import("@/lib/contenido/leer")
const { leerPrecios, leerPreciosDelSitio } = await import("@/lib/precios")
const { programacionDeFabrica } = await import("@/lib/contenido/programacion")
const { preciosPorDefecto } = await import("@/lib/predio/tarifas")

const conEtiqueta = (etiqueta: string) => {
  const encontradas = estado.cacheadas.filter(({ opciones }) => opciones.tags?.includes(etiqueta))
  expect(encontradas).toHaveLength(1)
  return encontradas[0]
}

beforeEach(() => {
  estado.filas = []
  estado.fila = null
  estado.ajuste = null
  estado.falla = false
  estado.lecturasDePrecios = 0
  estado.consultasDeContenido = []
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("caché de los datos del sitio", () => {
  it("las etiquetas son distintas entre sí", () => {
    expect(new Set([ETIQUETA_CONTENIDO, ETIQUETA_PROGRAMACION, ETIQUETA_PRECIOS]).size).toBe(3)
  })

  it("el contenido se lee por unstable_cache con su etiqueta y 1 hora de respaldo", async () => {
    await contenidoDelSitio()
    expect(conEtiqueta(ETIQUETA_CONTENIDO).opciones).toEqual({ tags: [ETIQUETA_CONTENIDO], revalidate: 3600 })
  })

  it("la programación se lee por unstable_cache con su etiqueta y 1 hora de respaldo", async () => {
    await programacionDelSitio()
    expect(conEtiqueta(ETIQUETA_PROGRAMACION).opciones).toEqual({ tags: [ETIQUETA_PROGRAMACION], revalidate: 3600 })
  })

  it("los precios del sitio se leen por unstable_cache con su etiqueta y 1 hora de respaldo", () => {
    expect(conEtiqueta(ETIQUETA_PRECIOS).opciones).toEqual({ tags: [ETIQUETA_PRECIOS], revalidate: 3600 })
    expect(leerPreciosDelSitio).toBe(conEtiqueta(ETIQUETA_PRECIOS).envuelta)
    expect(conEtiqueta(ETIQUETA_PRECIOS).fn).toBe(leerPrecios)
  })

  it("si la base falla, el contenido sale de fábrica pero el error no queda dentro del caché", async () => {
    estado.falla = true
    const contenido = await contenidoDelSitio()
    expect(contenido.contacto).toBeDefined()
    expect(console.error).toHaveBeenCalled()
    await expect(conEtiqueta(ETIQUETA_CONTENIDO).fn()).rejects.toThrow("base caída")
  })

  it("si la base falla, la programación sale de fábrica pero el error no queda dentro del caché", async () => {
    estado.falla = true
    expect(await programacionDelSitio()).toBe(programacionDeFabrica)
    expect(console.error).toHaveBeenCalled()
    await expect(conEtiqueta(ETIQUETA_PROGRAMACION).fn()).rejects.toThrow("base caída")
  })

  it("el contenido solo cachea las claves del sitio: fijas, fichas y estudiantiles, no la tesorería ni la programación", async () => {
    await contenidoDelSitio()
    const { where } = estado.consultasDeContenido[0] as { where: { clave: { in: string[] } } }
    const claves = where.clave.in
    expect(claves).toContain("inicio")
    expect(claves.some((c) => c.startsWith("ficha-"))).toBe(true)
    expect(claves.some((c) => c.startsWith("estudiantil-"))).toBe(true)
    for (const ajena of ["socios", "conceptos-de-caja", "programacion"]) expect(claves).not.toContain(ajena)
  })

  it("la programación sin guardar sale de fábrica", async () => {
    expect(await programacionDelSitio()).toBe(programacionDeFabrica)
  })

  it("los precios del sitio fallan igual que leerPrecios si la base falla", async () => {
    estado.falla = true
    await expect(leerPreciosDelSitio()).rejects.toThrow("base caída")
  })

  it("leerPrecios sigue leyendo la base en cada llamada, sin caché", async () => {
    expect(await leerPrecios()).toBe(preciosPorDefecto)
    await leerPrecios()
    expect(estado.lecturasDePrecios).toBe(2)
    expect(leerPrecios).not.toBe(leerPreciosDelSitio)
  })
})
