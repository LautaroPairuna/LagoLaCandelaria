import { beforeEach, describe, expect, it, vi } from "vitest"

// The real action, with the session and the database simulated: each step records what it
// locks or writes, in order.
const estado = vi.hoisted(() => ({ fila: [{ estado: "CONFIRMADA", ingresoEn: null }] as { estado: string; ingresoEn: Date | null }[], adentro: 0, pasos: [] as string[] }))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/panel/actividad", () => ({ anotar: vi.fn() }))
vi.mock("@/lib/panel/sesion", () => ({ permisoParaAccion: async () => ({ user: { name: "Prueba", role: "reservas" } }) }))
vi.mock("@/lib/prisma", () => {
  const paso = (nombre: string, resultado: unknown = { count: 1 }) => async () => (estado.pasos.push(nombre), resultado)
  const tx = {
    $queryRaw: async (partes: TemplateStringsArray) => (estado.pasos.push(partes.join("?").trim()), estado.fila),
    reservaPersona: { count: async () => estado.adentro },
    ocupacion: { updateMany: paso("cambia el lugar"), createMany: paso("ocupa el lugar") },
    reserva: { update: paso("actualiza la reserva", {}) },
  }
  const cliente = {
    // What the page read a moment ago: a confirmed reservation for 2099 with parrilla P1.
    reserva: {
      findUnique: async () => ({
        id: 1,
        codigo: "C",
        modulo: "FINDE_FAMILIA",
        estado: "CONFIRMADA",
        desde: new Date("2099-01-03T00:00:00Z"),
        hasta: new Date("2099-01-03T00:00:00Z"),
        ingresoEn: null,
        detalle: { lugares: [{ id: "P1", nombre: "Parrilla 1" }] },
        adultos: 2,
        menores: 0,
        personas: [],
        ocupaciones: [{ unidadId: "P1", fecha: new Date("2099-01-03T00:00:00Z"), hora: 0, unidad: { tipo: "PARRILLA", etiqueta: "1", capacidad: 10 } }],
      }),
    },
    unidad: { findMany: async () => [{ id: "P2", tipo: "PARRILLA", etiqueta: "2", capacidad: 10 }] },
    ocupacion: { findMany: async () => [] },
    $transaction: async (tarea: (cliente: typeof tx) => Promise<unknown>) => tarea(tx),
  }
  return { db: () => cliente }
})

const { reasignarLugar } = await import("@/app/panel/reservas/lugares")

const bloqueo = "SELECT estado, ingresoEn FROM reservas WHERE id = ? FOR UPDATE"

beforeEach(() => {
  estado.fila = [{ estado: "CONFIRMADA", ingresoEn: null }]
  estado.adentro = 0
  estado.pasos = []
})

describe("reasignarLugar", () => {
  it("bloquea primero la reserva y después cambia el lugar", async () => {
    expect(await reasignarLugar({ reservaId: 1, desde: "P1", hacia: "P2" })).toEqual({ ok: true })
    expect(estado.pasos).toEqual([bloqueo, "cambia el lugar", "actualiza la reserva"])
  })

  it("si la cancelaron mientras tanto, no toca los lugares", async () => {
    estado.fila = [{ estado: "CANCELADA", ingresoEn: null }]
    expect(await reasignarLugar({ reservaId: 1, desde: "P1", hacia: "P2" })).toEqual({ ok: false, error: "La reserva está cancelada: no tiene lugar para cambiar." })
    expect(estado.pasos).toEqual([bloqueo])
  })

  it("si el grupo ingresó mientras tanto, no toca los lugares", async () => {
    estado.adentro = 1
    expect(await reasignarLugar({ reservaId: 1, desde: "P1", hacia: "P2" })).toEqual({ ok: false, error: "El grupo ya ingresó: el lugar es el que están ocupando y ya no se reasigna." })
    expect(estado.pasos).toEqual([bloqueo])
  })
})
