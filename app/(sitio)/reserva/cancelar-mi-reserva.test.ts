import { beforeEach, describe, expect, it, vi } from "vitest"

// The real action, with the database simulated: each step records what it writes, in order.
const estado = vi.hoisted(() => ({ estadoReal: "CONFIRMADA", pasos: [] as string[] }))

vi.mock("next/headers", () => ({ headers: async () => new Headers() }))
vi.mock("@/lib/panel/actividad", () => ({ anotarDelCliente: vi.fn() }))
vi.mock("@/lib/prisma", () => {
  const cliente = {
    reserva: {
      // What the page read a moment ago: still confirmed.
      findUnique: async () => ({ id: 1, codigo: "C", estado: "CONFIRMADA", desde: new Date("2099-01-01T00:00:00Z"), ingresoEn: null, notas: null }),
      updateMany: async ({ where }: { where: { estado?: { not: string } } }) => {
        if (where.estado && estado.estadoReal === where.estado.not) return { count: 0 }
        estado.pasos.push("cancela la reserva")
        estado.estadoReal = "CANCELADA"
        return { count: 1 }
      },
      update: async () => {
        throw new Error("cancelarMiReserva must not write without checking the reservation state")
      },
    },
    ocupacion: { deleteMany: async () => (estado.pasos.push("libera lugares"), { count: 1 }) },
    $transaction: async (tarea: (tx: unknown) => Promise<unknown>) => tarea(cliente),
  }
  return { db: () => cliente }
})

const { cancelarMiReserva } = await import("@/app/(sitio)/reserva/acciones")

beforeEach(() => {
  estado.estadoReal = "CONFIRMADA"
  estado.pasos = []
})

describe("el cliente cancela desde la web", () => {
  it("cancela la reserva y después libera los lugares", async () => {
    expect(await cancelarMiReserva("token")).toEqual({ ok: true })
    expect(estado.pasos).toEqual(["cancela la reserva", "libera lugares"])
  })

  it("si el panel la canceló un momento antes, no vuelve a liberar los lugares", async () => {
    estado.estadoReal = "CANCELADA"
    expect(await cancelarMiReserva("token")).toEqual({ ok: true })
    expect(estado.pasos).toEqual([])
  })
})
