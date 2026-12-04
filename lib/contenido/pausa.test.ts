import { describe, expect, it } from "vitest"

import { esquemaDe } from "@/lib/contenido/campos"
import { camposDePropuestaEstudiantil, propuestaEstudiantilDe, propuestasEstudiantiles, propuestaEstudiantilReservable, seccionesEstudiantilesCon } from "@/lib/contenido/estudiantiles"

const fabrica = (id: string) => {
  const encontrada = propuestasEstudiantiles.find(({ propuesta }) => propuesta.id === id)
  if (!encontrada) throw new Error(`No existe ${id}`)
  return propuestaEstudiantilDe(encontrada.propuesta)
}

const pausada = (id: string) => ({ ...fabrica(id), activa: false })

describe("pausar propuestas estudiantiles", () => {
  it("una propuesta guardada antes de poder pausarla sigue activa", () => {
    const guardadaAntes: Partial<ReturnType<typeof fabrica>> = fabrica("jornada-1")
    delete guardadaAntes.activa
    expect(esquemaDe(camposDePropuestaEstudiantil).parse(guardadaAntes)).toMatchObject({ activa: true })
  })

  it("guarda la pausa y rechaza valores que no son sí o no", () => {
    expect(esquemaDe(camposDePropuestaEstudiantil).parse(pausada("jornada-1"))).toMatchObject({ activa: false })
    expect(esquemaDe(camposDePropuestaEstudiantil).safeParse({ ...fabrica("jornada-1"), activa: "no" }).success).toBe(false)
  })

  it("las pausadas no se ven en la web y un grupo sin ninguna activa desaparece", () => {
    const secciones = seccionesEstudiantilesCon({ "campamento-11": pausada("campamento-11") })
    const ids = secciones.flatMap((seccion) => seccion.propuestas.map((propuesta) => propuesta.id))
    expect(ids).not.toContain("campamento-11")
    expect(ids).toContain("campamento-9")
    expect(ids).toHaveLength(propuestasEstudiantiles.length - 1)

    const jornadas = propuestasEstudiantiles.filter(({ seccion }) => seccion.id === "jornada").map(({ propuesta }) => propuesta.id)
    const sinJornadas = seccionesEstudiantilesCon(Object.fromEntries(jornadas.map((id) => [id, pausada(id)])))
    expect(sinJornadas.map((seccion) => seccion.id)).not.toContain("jornada")
  })

  it("solo se puede pedir una propuesta que existe y está activa", () => {
    const secciones = seccionesEstudiantilesCon({ "campamento-11": pausada("campamento-11") })
    expect(propuestaEstudiantilReservable(secciones, "campamento-9")?.id).toBe("campamento-9")
    expect(propuestaEstudiantilReservable(secciones, "campamento-11")).toBeUndefined()
    expect(propuestaEstudiantilReservable(secciones, "inventada")).toBeUndefined()
  })
})
