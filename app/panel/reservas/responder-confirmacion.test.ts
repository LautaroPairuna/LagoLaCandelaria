import { beforeEach, describe, expect, it, vi } from "vitest"

// The action runs for real; only the session, the database and Next's cache are simulated.
const estado = vi.hoisted(() => ({ rol: "clientes", reserva: { estado: "CONFIRMADA" as string, existe: true }, escrituras: [] as string[] }))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/panel/actividad", () => ({ anotar: vi.fn() }))
vi.mock("@/lib/panel/sesion", async () => {
  const { ErrorHumano, mensajes } = await import("@/lib/errores")
  const { puedeVer } = await import("@/lib/panel/roles")
  return {
    permisoParaAccion: async (...paneles: Parameters<typeof puedeVer>[1][]) => {
      if (!paneles.some((panel) => puedeVer(estado.rol, panel))) throw new ErrorHumano(mensajes.sinPermiso)
      return { user: { name: "Prueba", role: estado.rol } }
    },
  }
})
vi.mock("@/lib/prisma", () => {
  const cliente = {
    reserva: {
      findUnique: async () => null,
      count: async () => (estado.reserva.existe ? 1 : 0),
      updateMany: async ({ where, data }: { where: { estado?: { not: string } }; data: Record<string, unknown> }) => {
        if (!estado.reserva.existe || (where.estado && estado.reserva.estado === where.estado.not)) return { count: 0 }
        estado.escrituras.push(`reserva ${JSON.stringify({ estado: data.estado, confirmacion: data.confirmacion ?? null })}`)
        if (typeof data.estado === "string") estado.reserva.estado = data.estado
        return { count: 1 }
      },
      update: async () => {
        throw new Error("responderConfirmacion must not write without checking the reservation state")
      },
    },
    ocupacion: {
      deleteMany: async () => {
        estado.escrituras.push("libera lugares")
        return { count: 1 }
      },
    },
    $transaction: async (tarea: (tx: unknown) => Promise<unknown>) => tarea(cliente),
  }
  return { db: () => cliente }
})

const { cancelarReserva, responderConfirmacion } = await import("@/app/panel/reservas/acciones")

beforeEach(() => {
  estado.reserva = { estado: "CONFIRMADA", existe: true }
  estado.escrituras = []
})

describe("responderConfirmacion", () => {
  it("solo Clientes no puede cancelar y no se escribe nada", async () => {
    estado.rol = "clientes"
    expect(await responderConfirmacion(1, "CANCELO")).toEqual({ ok: false, error: "Para cancelar la reserva hace falta el permiso de Reservas. Pedíselo a Dirección." })
    expect(estado.escrituras).toEqual([])
  })

  it("solo Clientes anota que confirmó", async () => {
    estado.rol = "clientes"
    expect(await responderConfirmacion(1, "CONFIRMO")).toEqual({ ok: true })
    expect(estado.escrituras).toEqual([`reserva {"confirmacion":"CONFIRMO"}`])
  })

  it("con Reservas, No viene cancela y libera los lugares", async () => {
    estado.rol = "reservas"
    expect(await responderConfirmacion(1, "CANCELO")).toEqual({ ok: true })
    expect(estado.escrituras).toEqual([`reserva {"estado":"CANCELADA","confirmacion":"CANCELO"}`, "libera lugares"])
  })

  it("una reserva ya cancelada no cambia su respuesta", async () => {
    estado.rol = "reservas"
    estado.reserva = { estado: "CANCELADA", existe: true }
    for (const respuesta of ["CONFIRMO", "SIN_RESPUESTA", "CANCELO"] as const) {
      expect(await responderConfirmacion(1, respuesta)).toEqual({ ok: false, error: "Esta reserva ya estaba cancelada. Actualizá la página para ver cómo quedó." })
    }
    expect(estado.escrituras).toEqual([])
  })

  it("sin Clientes ni Reservas no responde", async () => {
    estado.rol = "puerta"
    expect(await responderConfirmacion(1, "CONFIRMO")).toMatchObject({ ok: false })
    expect(estado.escrituras).toEqual([])
  })

  it("una reserva que ya no existe avisa eso, no que estaba cancelada", async () => {
    estado.rol = "reservas"
    estado.reserva = { estado: "CONFIRMADA", existe: false }
    expect(await responderConfirmacion(1, "CONFIRMO")).toEqual({ ok: false, error: "Esa reserva ya no existe. Actualizá la página." })
    expect(estado.escrituras).toEqual([])
  })
})

describe("cancelarReserva", () => {
  it("bloquea primero la reserva y después libera los lugares", async () => {
    estado.rol = "reservas"
    expect(await cancelarReserva(1)).toEqual({ ok: true })
    expect(estado.escrituras).toEqual([`reserva {"estado":"CANCELADA","confirmacion":null}`, "libera lugares"])
  })

  it("si ya estaba cancelada no toca los lugares", async () => {
    estado.rol = "reservas"
    estado.reserva = { estado: "CANCELADA", existe: true }
    expect(await cancelarReserva(1)).toMatchObject({ ok: false })
    expect(estado.escrituras).toEqual([])
  })
})
