"use server"

import { revalidatePath, updateTag } from "next/cache"
import { z } from "zod"

import { Prisma } from "@/generated/prisma/client"
import { ETIQUETA_PROGRAMACION } from "@/lib/cache-del-sitio"
import { CLAVE_DE_PROGRAMACION, esquemaDeProgramacion, type Programacion } from "@/lib/contenido/programacion"
import { accion, ErrorHumano, validar, type Resultado } from "@/lib/errores"
import { anotar } from "@/lib/panel/actividad"
import { permisoParaAccion } from "@/lib/panel/sesion"
import { db } from "@/lib/prisma"

const cambio = z.string().trim().min(1).max(200)
const version = z.iso.datetime().nullable()

const cambiadaPorOtro = "Alguien más cambió la programación recién. Actualizá la página para ver cómo quedó."

/// Guarda la programación entera. `version` es la fecha del último guardado que vio el
/// panel: si cambió en el medio, no se pisa lo que guardó otra persona.
export async function guardarProgramacion(valor: Programacion, versionVista: string | null, queCambio: string): Promise<Resultado<{ programacion: Programacion; version: string }>> {
  return accion("guardarProgramacion", async () => {
    const sesion = await permisoParaAccion("programacion")
    const programacion = validar(esquemaDeProgramacion, valor)
    const vista = version.parse(versionVista)
    const detalle = cambio.parse(queCambio)
    const datos = { valor: programacion, actualizadoPor: sesion.user.name }

    let guardada: Date
    if (vista === null) {
      // Si otra persona la guardó primero, la clave ya existe y el alta falla.
      const creada = await db()
        .contenido.create({ data: { clave: CLAVE_DE_PROGRAMACION, ...datos }, select: { actualizadoEn: true } })
        .catch(async (error: unknown) => {
          if (await db().contenido.findUnique({ where: { clave: CLAVE_DE_PROGRAMACION }, select: { clave: true } })) throw new ErrorHumano(cambiadaPorOtro)
          throw error
        })
      guardada = creada.actualizadoEn
    } else {
      // Solo se actualiza si sigue siendo la versión que vio el panel; si no, Prisma no la encuentra.
      const actualizada = await db()
        .contenido.update({ where: { clave: CLAVE_DE_PROGRAMACION, actualizadoEn: new Date(vista) }, data: datos, select: { actualizadoEn: true } })
        .catch((error: unknown) => {
          if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") throw new ErrorHumano(cambiadaPorOtro)
          throw error
        })
      guardada = actualizada.actualizadoEn
    }

    updateTag(ETIQUETA_PROGRAMACION)
    revalidatePath("/", "layout")
    await anotar(sesion, { seccion: "programacion", accion: "cambió la programación", detalle })
    return { ok: true, programacion, version: guardada.toISOString() }
  })
}
