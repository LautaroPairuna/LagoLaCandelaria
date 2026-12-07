import { beforeEach, describe, expect, it, vi } from "vitest"

// The real actions, with the session, the database and next/cache simulated.
const estado = vi.hoisted(() => ({ falla: false }))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), updateTag: vi.fn(), unstable_cache: <T>(fn: T) => fn }))
vi.mock("@/lib/panel/actividad", () => ({ anotar: vi.fn() }))
vi.mock("@/lib/panel/sesion", () => ({ permisoParaAccion: async () => ({ user: { name: "Prueba", role: "administracion" } }) }))
vi.mock("@/lib/prisma", () => {
  const escribir = (resultado: unknown) => async () => {
    if (estado.falla) throw new Error("base caída")
    return resultado
  }
  return {
    db: () => ({
      contenido: {
        upsert: escribir({}),
        deleteMany: escribir({ count: 1 }),
        create: escribir({ actualizadoEn: new Date("2026-01-01T00:00:00Z") }),
        update: escribir({ actualizadoEn: new Date("2026-01-02T00:00:00Z") }),
      },
      ajuste: { upsert: escribir({}) },
    }),
  }
})

const { revalidatePath, updateTag } = await import("next/cache")
const { ETIQUETA_CONTENIDO, ETIQUETA_PRECIOS, ETIQUETA_PROGRAMACION } = await import("@/lib/cache-del-sitio")
const { guardarContenido, restaurarContenido } = await import("@/app/panel/sitio/acciones")
const { guardarProgramacion } = await import("@/app/panel/programacion/acciones")
const { guardarPreciosDelPanel } = await import("@/app/panel/general/precios/acciones")
const { programacionDeFabrica } = await import("@/lib/contenido/programacion")
const { preciosPorDefecto } = await import("@/lib/predio/tarifas")
const { registro } = await import("@/lib/contenido/registro")

const { clave, porDefecto } = registro[0]

beforeEach(() => {
  vi.clearAllMocks()
  estado.falla = false
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("el panel vence el caché del sitio al guardar", () => {
  it("guardar contenido vence la etiqueta de contenido y conserva revalidatePath", async () => {
    const resultado = await guardarContenido(clave, porDefecto)
    expect(resultado.ok).toBe(true)
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(ETIQUETA_CONTENIDO)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
  })

  it("guardar contenido no vence nada si la sección no existe o la base falla", async () => {
    expect((await guardarContenido("no-existe", {})).ok).toBe(false)
    expect(updateTag).not.toHaveBeenCalled()
    estado.falla = true
    expect((await guardarContenido(clave, porDefecto)).ok).toBe(false)
    expect(updateTag).not.toHaveBeenCalled()
  })

  it("restaurar contenido vence la etiqueta de contenido, y no si falla", async () => {
    expect((await restaurarContenido(clave)).ok).toBe(true)
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(ETIQUETA_CONTENIDO)
    vi.clearAllMocks()
    estado.falla = true
    expect((await restaurarContenido(clave)).ok).toBe(false)
    expect(updateTag).not.toHaveBeenCalled()
  })

  it("guardar la programación vence su etiqueta, y no si es inválida o la base falla", async () => {
    expect((await guardarProgramacion(programacionDeFabrica, null, "prueba")).ok).toBe(true)
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(ETIQUETA_PROGRAMACION)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    vi.clearAllMocks()
    expect((await guardarProgramacion({ invalida: true } as never, null, "prueba")).ok).toBe(false)
    estado.falla = true
    expect((await guardarProgramacion(programacionDeFabrica, null, "prueba")).ok).toBe(false)
    expect(updateTag).not.toHaveBeenCalled()
  })

  it("guardar precios vence su etiqueta, y no si son inválidos o la base falla", async () => {
    expect((await guardarPreciosDelPanel(preciosPorDefecto)).ok).toBe(true)
    expect(updateTag).toHaveBeenCalledExactlyOnceWith(ETIQUETA_PRECIOS)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    vi.clearAllMocks()
    expect((await guardarPreciosDelPanel({ ...preciosPorDefecto, bungalow: -1 })).ok).toBe(false)
    estado.falla = true
    expect((await guardarPreciosDelPanel(preciosPorDefecto)).ok).toBe(false)
    expect(updateTag).not.toHaveBeenCalled()
  })
})
