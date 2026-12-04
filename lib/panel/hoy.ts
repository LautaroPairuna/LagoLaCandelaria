import type { Modulo } from "@/generated/prisma/enums"

/// Las propuestas tal como se ven en la web; el restaurante va aparte, fuera del total.
const propuestas = [
  { id: "familia", nombre: "Finde en familia", modulos: ["FINDE_FAMILIA"] },
  { id: "estudiantil", nombre: "Propuesta estudiantil", modulos: ["CAMPAMENTO", "SALIDA_EDUCATIVA", "VIAJE_EGRESADOS"] },
  { id: "aventura", nombre: "Deportes en la naturaleza", modulos: ["ACTIVIDAD_AVENTURA", "NADO"] },
  { id: "bungalows", nombre: "Bungalows", modulos: ["BUNGALOW"] },
] as const satisfies readonly { id: string; nombre: string; modulos: readonly Modulo[] }[]

type LlegadaParaHoy = { modulo: Modulo | string; total: number; adentro: number; salieron: number }

export function llegadasPorPropuesta(llegadas: readonly LlegadaParaHoy[]) {
  const sumar = (filtro: (modulo: string) => boolean) => {
    const elegidas = llegadas.filter((llegada) => filtro(llegada.modulo))
    return { vienen: elegidas.reduce((suma, llegada) => suma + llegada.total, 0), llegaron: elegidas.reduce((suma, llegada) => suma + llegada.adentro + llegada.salieron, 0) }
  }
  const filas = propuestas.map((propuesta) => ({ id: propuesta.id, nombre: propuesta.nombre, ...sumar((modulo) => (propuesta.modulos as readonly string[]).includes(modulo)) }))
  return {
    filas,
    total: { vienen: filas.reduce((suma, fila) => suma + fila.vienen, 0), llegaron: filas.reduce((suma, fila) => suma + fila.llegaron, 0) },
    restaurante: sumar((modulo) => modulo === "RESTAURANTE"),
  }
}
