import { beforeEach, describe, expect, it, vi } from "vitest"

import type { NuevaReserva } from "@/lib/reservas"

// Only the database is simulated: each step records what it locks or writes, in order.
const estado = vi.hoisted(() => ({ fila: [{ estado: "CONFIRMADA", ingresoEn: null }] as { estado: string; ingresoEn: Date | null }[], pasos: [] as string[] }))

vi.mock("@/lib/prisma", () => {
  const anotar = (paso: string, resultado: unknown = {}) => async () => (estado.pasos.push(paso), resultado)
  const tx = {
    $queryRaw: async (partes: TemplateStringsArray) => (estado.pasos.push(partes.join("?").trim()), estado.fila),
    reserva: { findUniqueOrThrow: anotar("lee la reserva", { clienteId: 7 }), update: anotar("actualiza la reserva", { id: 1, token: "t", codigo: "C" }) },
    cliente: { update: anotar("actualiza el cliente") },
    ocupacion: { deleteMany: anotar("libera lugares"), createMany: anotar("ocupa lugares") },
    reservaPersona: { deleteMany: anotar("borra personas") },
  }
  return { db: () => ({ $transaction: async (tarea: (cliente: typeof tx) => Promise<unknown>) => tarea(tx) }) }
})

const { crearReserva } = await import("@/lib/reservas")

const cambio = {
  modulo: "FINDE_FAMILIA",
  desde: "2026-12-20",
  hasta: "2026-12-20",
  ingreso: "09:00",
  salida: "19:00",
  cliente: { nombre: "Ana", apellido: "Paz", dni: null, email: null, telefono: "3870000000" },
  grupo: { adultos: 2, menores: 0, sinCargo: 0 },
  cotizacion: { total: 1000 },
  reemplaza: 1,
} as unknown as NuevaReserva

beforeEach(() => {
  estado.fila = [{ estado: "CONFIRMADA", ingresoEn: null }]
  estado.pasos = []
})

describe("modificar una reserva", () => {
  it("bloquea primero la fila de la reserva y después cambia los lugares", async () => {
    await crearReserva(cambio)
    expect(estado.pasos[0]).toBe("SELECT estado, ingresoEn FROM reservas WHERE id = ? FOR UPDATE")
    expect(estado.pasos.indexOf("libera lugares")).toBeGreaterThan(0)
  })

  it("si la cancelaron mientras tanto, no toca nada", async () => {
    estado.fila = [{ estado: "CANCELADA", ingresoEn: null }]
    await expect(crearReserva(cambio)).rejects.toThrow("Esta reserva está cancelada: hacé una nueva.")
    expect(estado.pasos).toEqual(["SELECT estado, ingresoEn FROM reservas WHERE id = ? FOR UPDATE"])
  })

  it("si ya no existe, no toca nada", async () => {
    estado.fila = []
    await expect(crearReserva(cambio)).rejects.toThrow("No encontramos esa reserva.")
    expect(estado.pasos).toHaveLength(1)
  })

  it("si el grupo ingresó mientras tanto, no toca nada", async () => {
    estado.fila = [{ estado: "CONFIRMADA", ingresoEn: new Date() }]
    await expect(crearReserva(cambio)).rejects.toThrow("Esta reserva ya no se puede modificar por la web. Escribinos por WhatsApp.")
    expect(estado.pasos).toHaveLength(1)
  })
})
