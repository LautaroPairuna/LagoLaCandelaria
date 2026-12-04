import { z } from "zod"

import { esFechaIso, sumarDiasIso } from "@/lib/predio/fechas"

export const PRIORIDADES = ["ALTA", "MEDIA", "BAJA"] as const
export const ESTADOS_DE_TAREA = ["PENDIENTE", "EN_CURSO", "HECHO"] as const
export type EstadoDeTarea = (typeof ESTADOS_DE_TAREA)[number]
export type Prioridad = (typeof PRIORIDADES)[number]

export const nombreDePrioridad: Record<Prioridad, string> = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" }
export const nombreDeEstado: Record<EstadoDeTarea, string> = { PENDIENTE: "Pendiente", EN_CURSO: "En curso", HECHO: "Hecho" }

/// Con cuántos días de anticipación un vencimiento empieza a avisar (y aparece en Hoy).
export const DIAS_DE_AVISO = 30

export function siguienteEstado(estado: EstadoDeTarea): EstadoDeTarea {
  return ESTADOS_DE_TAREA[(ESTADOS_DE_TAREA.indexOf(estado) + 1) % ESTADOS_DE_TAREA.length]
}

function diasEntre(desde: string, hasta: string) {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000)
}

export function estadoDeVencimiento(vence: string, hoy: string) {
  const faltan = diasEntre(hoy, vence)
  if (faltan < 0) return { texto: `Venció hace ${-faltan} ${faltan === -1 ? "día" : "días"}`, aviso: true, vencido: true }
  if (faltan === 0) return { texto: "Vence hoy", aviso: true, vencido: false }
  if (vence <= sumarDiasIso(hoy, DIAS_DE_AVISO)) return { texto: `${faltan === 1 ? "Falta 1 día" : `Faltan ${faltan} días`}`, aviso: true, vencido: false }
  return { texto: "Al día", aviso: false, vencido: false }
}

export const datosDeTarea = z.object({
  tarea: z.string().trim().min(3, "Escribí qué hay que hacer.").max(160, "Acortá un poco la tarea."),
  lugar: z.string().trim().max(60, "Acortá el lugar.").default(""),
  prioridad: z.enum(PRIORIDADES, "Elegí la prioridad."),
  aCargo: z.string().trim().max(80, "Acortá el nombre.").default(""),
})

export const datosDeVencimiento = z.object({
  nombre: z.string().trim().min(3, "Escribí qué vence.").max(120, "Acortá un poco el nombre."),
  vence: z.string().refine(esFechaIso, "Elegí una fecha válida."),
})
