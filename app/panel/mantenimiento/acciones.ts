"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { accion, ErrorHumano, validar, type Resultado } from "@/lib/errores"
import { anotar } from "@/lib/panel/actividad"
import { datosDeTarea, datosDeVencimiento, nombreDeEstado, siguienteEstado } from "@/lib/panel/mantenimiento"
import { permisoParaAccion } from "@/lib/panel/sesion"
import { aFechaDb } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"

const id = z.number().int().positive()

function listo(): Resultado {
  revalidatePath("/panel", "layout")
  return { ok: true }
}

export async function guardarTarea(tareaId: number | null, datos: z.input<typeof datosDeTarea>): Promise<Resultado> {
  return accion("guardarTarea", async () => {
    const sesion = await permisoParaAccion("mantenimiento")
    const entrada = validar(datosDeTarea, datos)
    if (tareaId === null) {
      await db().tareaDeMantenimiento.create({ data: entrada })
      await anotar(sesion, { seccion: "mantenimiento", accion: "sumó tarea", detalle: `Sumó la tarea «${entrada.tarea}»` })
    } else {
      const { count } = await db().tareaDeMantenimiento.updateMany({ where: { id: id.parse(tareaId) }, data: entrada })
      if (count === 0) throw new ErrorHumano("Esa tarea ya no estaba: alguien la borró. Te mostramos cómo quedó.")
      await anotar(sesion, { seccion: "mantenimiento", accion: "cambió tarea", detalle: `Cambió la tarea «${entrada.tarea}»` })
    }
    return listo()
  })
}

export async function avanzarTarea(tareaId: number): Promise<Resultado> {
  return accion("avanzarTarea", async () => {
    const sesion = await permisoParaAccion("mantenimiento")
    const tarea = await db().tareaDeMantenimiento.findUnique({ where: { id: id.parse(tareaId) }, select: { tarea: true, estado: true } })
    if (!tarea) throw new ErrorHumano("Esa tarea ya no estaba: alguien la borró. Te mostramos cómo quedó.")
    const estado = siguienteEstado(tarea.estado)
    const { count } = await db().tareaDeMantenimiento.updateMany({ where: { id: tareaId, estado: tarea.estado }, data: { estado } })
    if (count === 0) throw new ErrorHumano("Esa tarea cambió recién: alguien la movió o la borró. Te mostramos cómo quedó.")
    await anotar(sesion, { seccion: "mantenimiento", accion: "cambió estado", detalle: `Pasó «${tarea.tarea}» a ${nombreDeEstado[estado].toLowerCase()}` })
    return listo()
  })
}

export async function borrarTarea(tareaId: number): Promise<Resultado> {
  return accion("borrarTarea", async () => {
    const sesion = await permisoParaAccion("mantenimiento")
    const tarea = await db().tareaDeMantenimiento.findUnique({ where: { id: id.parse(tareaId) }, select: { tarea: true } })
    if (!tarea) return listo()
    await db().tareaDeMantenimiento.deleteMany({ where: { id: tareaId } })
    await anotar(sesion, { seccion: "mantenimiento", accion: "borró tarea", detalle: `Borró la tarea «${tarea.tarea}»` })
    return listo()
  })
}

export async function guardarVencimiento(vencimientoId: number | null, datos: z.input<typeof datosDeVencimiento>): Promise<Resultado> {
  return accion("guardarVencimiento", async () => {
    const sesion = await permisoParaAccion("mantenimiento")
    const entrada = validar(datosDeVencimiento, datos)
    const data = { nombre: entrada.nombre, vence: aFechaDb(entrada.vence) }
    if (vencimientoId === null) {
      await db().vencimiento.create({ data })
    } else {
      const { count } = await db().vencimiento.updateMany({ where: { id: id.parse(vencimientoId) }, data })
      if (count === 0) throw new ErrorHumano("Ese vencimiento ya no estaba: alguien lo borró. Te mostramos cómo quedó.")
    }
    await anotar(sesion, { seccion: "mantenimiento", accion: "guardó vencimiento", detalle: `${entrada.nombre}: vence el ${entrada.vence.split("-").reverse().join("/")}` })
    return listo()
  })
}

export async function borrarVencimiento(vencimientoId: number): Promise<Resultado> {
  return accion("borrarVencimiento", async () => {
    const sesion = await permisoParaAccion("mantenimiento")
    const vencimiento = await db().vencimiento.findUnique({ where: { id: id.parse(vencimientoId) }, select: { nombre: true } })
    if (!vencimiento) return listo()
    await db().vencimiento.deleteMany({ where: { id: vencimientoId } })
    await anotar(sesion, { seccion: "mantenimiento", accion: "borró vencimiento", detalle: `Borró el vencimiento «${vencimiento.nombre}»` })
    return listo()
  })
}
