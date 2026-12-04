import { describe, expect, it } from "vitest"

import { esquemaDe } from "@/lib/contenido/campos"
import {
  esquemaDeProgramacion,
  horariosParaLaWeb,
  incluidasPorPropuesta,
  programacionDeFabrica,
  programacionGuardada,
  textoDeDias,
  textoDeHorario,
  type ActividadProgramada,
  type Programacion,
} from "@/lib/contenido/programacion"
import { contenidoPorDefecto, secciones } from "@/lib/contenido/secciones"
import { puedeVer } from "@/lib/panel/roles"

const actividad = (cambios: Partial<ActividadProgramada> = {}): ActividadProgramada => ({
  nombre: "Kayak",
  grupo: "En el agua",
  habilitada: true,
  propuestas: ["finde", "bungalow"],
  dias: ["Sáb", "Dom", "Feriados"],
  modo: "turnos",
  turnos: [{ desde: "10:00", hasta: "12:00" }],
  edades: "Todas las edades",
  nota: "",
  ...cambios,
})

const programacion = (actividades: ActividadProgramada[]): Programacion => ({ actividades, aclaracion: "" })

describe("programación de actividades", () => {
  it("la de fábrica es válida y trae los horarios reales del reglamento", () => {
    expect(esquemaDeProgramacion.safeParse(programacionDeFabrica).success).toBe(true)
    const tirolesa = programacionDeFabrica.actividades.find((item) => item.nombre === "Tirolesa")
    expect(tirolesa && textoDeHorario(tirolesa)).toBe("15 a 16.30 h")
  })

  it("rechaza horarios imposibles, nombres vacíos o repetidos y propuestas o días que no existen", () => {
    const invalida = (cambios: Partial<ActividadProgramada>) => esquemaDeProgramacion.safeParse(programacion([actividad(cambios)])).success
    expect(invalida({ turnos: [{ desde: "25:00", hasta: "" }] })).toBe(false)
    expect(invalida({ turnos: [{ desde: "12:00", hasta: "10:00" }] })).toBe(false)
    expect(invalida({ nombre: "  " })).toBe(false)
    expect(invalida({ propuestas: ["inventada" as never] })).toBe(false)
    expect(invalida({ dias: ["Domingo" as never] })).toBe(false)
    expect(invalida({ modo: "turnos", turnos: [] })).toBe(false)
    expect(esquemaDeProgramacion.safeParse(programacion([actividad(), actividad({ nombre: "kayak " })])).success).toBe(false)
  })

  it("escribe el horario como se lee en la web", () => {
    expect(textoDeHorario(actividad({ turnos: [{ desde: "10:00", hasta: "12:00" }, { desde: "13:00", hasta: "17:00" }] }))).toBe("10 a 12 h y 13 a 17 h")
    expect(textoDeHorario(actividad({ turnos: [{ desde: "15:00", hasta: "" }] }))).toBe("15 h")
    expect(textoDeHorario(actividad({ modo: "libre", turnos: [] }))).toBe("Libre, durante el día")
    expect(textoDeHorario(actividad({ modo: "coordinar", turnos: [] }))).toBe("A coordinar con los profes")
  })

  it("escribe los días en orden y resume los casos comunes", () => {
    expect(textoDeDias(["Feriados", "Dom", "Sáb"])).toBe("Sáb, dom y feriados")
    expect(textoDeDias(["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom", "Feriados"])).toBe("Todos los días")
    expect(textoDeDias(["Dom", "Lun"])).toBe("Lun, Dom")
    expect(textoDeDias([])).toBe("Ningún día")
  })

  it("en la web van las habilitadas de Finde en familia o Bungalows, en orden", () => {
    const lista = programacion([
      actividad({ nombre: "Kayak" }),
      actividad({ nombre: "Tirolesa", habilitada: false }),
      actividad({ nombre: "Fogón", propuestas: ["estudiantil"] }),
      actividad({ nombre: "Palestra", propuestas: ["bungalow"] }),
    ])
    expect(horariosParaLaWeb(lista).map((item) => item.nombre)).toEqual(["Kayak", "Palestra"])
  })

  it("cuenta cuántas habilitadas entran en cada propuesta", () => {
    const lista = programacion([actividad(), actividad({ nombre: "Tirolesa", habilitada: false }), actividad({ nombre: "Fogón", propuestas: ["estudiantil"] })])
    expect(incluidasPorPropuesta(lista)).toEqual({ finde: 1, bungalow: 1, estudiantil: 1, deportes: 0 })
  })

  it("lo guardado que no es válido se muestra con la de fábrica", () => {
    const guardada = programacion([actividad()])
    expect(programacionGuardada(guardada)).toEqual(guardada)
    expect(programacionGuardada({ actividades: "nada" })).toEqual(programacionDeFabrica)
    expect(programacionGuardada(undefined)).toEqual(programacionDeFabrica)
  })

  it("Reglamentos ya no edita los horarios, y lo guardado antes con horarios sigue valiendo", () => {
    expect(secciones.reglamentos.campos.map((campo) => campo.clave)).not.toContain("horarios")
    const guardadoAntes = { ...contenidoPorDefecto.reglamentos, horarios: [{ actividad: "Remo", horario: "De 11 a 17 hs", nota: "" }] }
    expect(esquemaDe(secciones.reglamentos.campos).safeParse(guardadoAntes).success).toBe(true)
  })

  it("la ve quien tiene el permiso de programación o Dirección, y nadie más", () => {
    expect(puedeVer("programacion", "programacion")).toBe(true)
    expect(puedeVer("admin", "programacion")).toBe(true)
    expect(puedeVer("profesor,reservas", "programacion")).toBe(false)
  })
})
