import "server-only"

import { unstable_cache } from "next/cache"
import { connection } from "next/server"
import { cache } from "react"

import { ETIQUETA_CONTENIDO, ETIQUETA_PROGRAMACION, SEGUNDOS_DE_CACHE_DEL_SITIO } from "@/lib/cache-del-sitio"
import { esquemaDe } from "@/lib/contenido/campos"
import { aplicarFicha, fichasDeActividades, fichasDeEstadias } from "@/lib/contenido/fichas"
import { seccionesEstudiantilesCon } from "@/lib/contenido/estudiantiles"
import { CLAVE_DE_PROGRAMACION, programacionDeFabrica, programacionGuardada, type Programacion } from "@/lib/contenido/programacion"
import { armarContenido, definicionDe, registro, type ContenidoDelSitio } from "@/lib/contenido/registro"
import { db } from "@/lib/prisma"

export type { ContenidoDelSitio }

export function validarSeccion(clave: string, valor: unknown) {
  const definicion = definicionDe(clave)
  if (!definicion) throw new Error(`Sección desconocida: ${clave}`)
  return esquemaDe(definicion.campos).parse(valor) as unknown
}

/// Las filas se cachean por etiqueta: si la base falla, el error sale del caché (no se guarda)
/// y quien llama muestra lo de fábrica. Solo las claves del sitio: la tesorería y la programación
/// comparten la tabla pero no se cachean acá.
const filasDelContenido = unstable_cache(
  async () => db().contenido.findMany({ where: { clave: { in: registro.map((definicion) => definicion.clave) } }, select: { clave: true, valor: true } }),
  ["sitio-contenido"],
  { tags: [ETIQUETA_CONTENIDO], revalidate: SEGUNDOS_DE_CACHE_DEL_SITIO },
)

const filaDeLaProgramacion = unstable_cache(
  async () => (await db().contenido.findUnique({ where: { clave: CLAVE_DE_PROGRAMACION }, select: { valor: true } })) ?? null,
  ["sitio-programacion"],
  { tags: [ETIQUETA_PROGRAMACION], revalidate: SEGUNDOS_DE_CACHE_DEL_SITIO },
)

/// Lo guardado desde el panel, sección por sección. Una sección que no se guardó nunca, o
/// que quedó vieja frente a lo que el sitio espera, se muestra con lo que trae el código.
export const contenidoDelSitio = cache(async (): Promise<ContenidoDelSitio> => {
  await connection()
  let filas: { clave: string; valor: unknown }[] = []
  try {
    filas = await filasDelContenido()
  } catch (error) {
    console.error(`[contenido] no se pudo leer, se muestra el contenido de fábrica: ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`)
  }
  const validos = new Map<string, unknown>()
  for (const fila of filas) {
    const definicion = definicionDe(fila.clave)
    if (!definicion) continue
    const leido = esquemaDe(definicion.campos).safeParse(fila.valor)
    if (leido.success) validos.set(fila.clave, leido.data)
    else console.error(`[contenido] la sección ${fila.clave} guardada no es válida, se muestra la de fábrica`)
  }
  return armarContenido(validos)
})

/// Las fichas con lo editado encima, en el orden del código.
export async function fichasDelSitio() {
  const { fichas } = await contenidoDelSitio()
  return {
    actividades: fichasDeActividades.map((ficha) => aplicarFicha(ficha, fichas[ficha.slug])),
    estadias: fichasDeEstadias.map((ficha) => aplicarFicha(ficha, fichas[ficha.slug])),
  }
}

export async function seccionesEstudiantilesDelSitio() {
  return seccionesEstudiantilesCon((await contenidoDelSitio()).estudiantiles)
}

/// La programación de actividades guardada desde el panel, o la de fábrica.
export const programacionDelSitio = cache(async (): Promise<Programacion> => {
  await connection()
  try {
    const fila = await filaDeLaProgramacion()
    if (!fila) return programacionDeFabrica
    const leida = programacionGuardada(fila.valor)
    if (leida === programacionDeFabrica) console.error("[contenido] la programación guardada no es válida, se muestra la de fábrica")
    return leida
  } catch (error) {
    console.error(`[contenido] no se pudo leer la programación, se muestra la de fábrica: ${error instanceof Error ? error.message.slice(0, 200) : String(error)}`)
  }
  return programacionDeFabrica
})

export async function guardarSeccion(clave: string, valor: unknown, usuario: string) {
  await db().contenido.upsert({
    where: { clave },
    create: { clave, valor: valor as object, actualizadoPor: usuario },
    update: { valor: valor as object, actualizadoPor: usuario },
  })
}

export async function restaurarSeccion(clave: string) {
  await db().contenido.deleteMany({ where: { clave } })
}

export async function ultimosCambios() {
  const filas = await db().contenido.findMany({ select: { clave: true, actualizadoEn: true, actualizadoPor: true } })
  return new Map(filas.map((fila) => [fila.clave, fila]))
}

export { registro }
