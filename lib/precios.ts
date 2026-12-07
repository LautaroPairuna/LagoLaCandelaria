import { unstable_cache } from "next/cache"
import { z } from "zod"

import { ETIQUETA_PRECIOS, SEGUNDOS_DE_CACHE_DEL_SITIO } from "@/lib/cache-del-sitio"
import { db } from "@/lib/prisma"
import { preciosPorDefecto, type Precios } from "@/lib/predio/tarifas"

const CLAVE = "precios"

const importe = z.number().int().min(0).max(100_000_000)
export const esquemaDePrecios = z.object({
  entrada: z.object({ finde: z.object({ adulto: importe, menor: importe }), semana: z.object({ adulto: importe, menor: importe }) }),
  nado: z.object({ finde: importe, semana: importe }),
  bungalow: importe,
})

/// Los precios vigentes: los que guardó la administración o, si no hay, los de fábrica.
/// Se guardan en `ajustes` como un JSON en una sola fila.
export async function leerPrecios(): Promise<Precios> {
  const fila = await db().ajuste.findUnique({ where: { clave: CLAVE } })
  if (!fila) return preciosPorDefecto
  try {
    return esquemaDePrecios.parse(JSON.parse(fila.valor))
  } catch {
    return preciosPorDefecto
  }
}

/// Para mostrar los precios en el sitio: cacheados, se vencen al guardarlos desde el panel.
/// Las reservas NO la usan: cotizan con `leerPrecios`, siempre fresca.
export const leerPreciosDelSitio = unstable_cache(leerPrecios, ["sitio-precios"], { tags: [ETIQUETA_PRECIOS], revalidate: SEGUNDOS_DE_CACHE_DEL_SITIO })

export async function guardarPrecios(precios: Precios) {
  const valor = JSON.stringify(esquemaDePrecios.parse(precios))
  await db().ajuste.upsert({ where: { clave: CLAVE }, create: { clave: CLAVE, valor }, update: { valor } })
}
