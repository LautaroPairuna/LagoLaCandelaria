import { z } from "zod"

/// Programación de actividades: qué actividades se hacen con la entrada de cada propuesta,
/// qué días, en qué horario y para qué edades. Se edita en el panel y se guarda en la tabla
/// `contenidos` con la clave `programacion`. Lo que está en pausa no se ve en la web.

export const CLAVE_DE_PROGRAMACION = "programacion"

export const PROPUESTAS_DE_ACTIVIDAD = [
  { id: "finde", nombre: "Finde en familia" },
  { id: "bungalow", nombre: "Bungalows" },
  { id: "estudiantil", nombre: "Estudiantil" },
  { id: "deportes", nombre: "Deportes" },
] as const
export type PropuestaDeActividad = (typeof PROPUESTAS_DE_ACTIVIDAD)[number]["id"]

/// Las propuestas cuyos horarios se publican: en las demás se acuerdan al reservar.
const conHorariosEnLaWeb: PropuestaDeActividad[] = ["finde", "bungalow"]

export const GRUPOS_DE_ACTIVIDAD = ["En el agua", "En altura", "Pileta y playa", "En tierra"] as const
export type GrupoDeActividad = (typeof GRUPOS_DE_ACTIVIDAD)[number]

export const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom", "Feriados"] as const
export type Dia = (typeof DIAS)[number]

export const EDADES = ["Todas las edades", "Desde 5 años", "Desde 8 años", "Desde 12 años", "Chicos de 5 a 12", "Mayores de 13"] as const

export const MODOS_DE_HORARIO = ["turnos", "libre", "coordinar"] as const
export type ModoDeHorario = (typeof MODOS_DE_HORARIO)[number]

const hora = /^([01]\d|2[0-3]):[0-5]\d$/

const esquemaDeTurno = z
  .object({
    desde: z.string().regex(hora, "Revisá la hora de inicio."),
    hasta: z.string().refine((valor) => valor === "" || hora.test(valor), "Revisá la hora de fin."),
  })
  .refine((turno) => turno.hasta === "" || turno.hasta > turno.desde, { path: ["hasta"], message: "La hora de fin tiene que ser después de la de inicio." })

const esquemaDeActividad = z
  .object({
    nombre: z.string().trim().min(1, "Escribí el nombre de la actividad.").max(60, "El nombre es muy largo: hasta 60 letras."),
    grupo: z.enum(GRUPOS_DE_ACTIVIDAD),
    habilitada: z.boolean(),
    propuestas: z.array(z.enum(PROPUESTAS_DE_ACTIVIDAD.map((item) => item.id))).max(PROPUESTAS_DE_ACTIVIDAD.length),
    dias: z.array(z.enum(DIAS)).max(DIAS.length),
    modo: z.enum(MODOS_DE_HORARIO),
    turnos: z.array(esquemaDeTurno).max(4, "Hasta 4 horarios por actividad."),
    edades: z.enum(EDADES),
    nota: z.string().trim().max(160, "La aclaración es muy larga: hasta 160 letras."),
  })
  .refine((actividad) => actividad.modo !== "turnos" || actividad.turnos.length > 0, { path: ["turnos"], message: "Sumá al menos un horario, o elegí «Libre» o «A coordinar»." })
  .transform((actividad) => ({
    ...actividad,
    propuestas: PROPUESTAS_DE_ACTIVIDAD.map((item) => item.id).filter((id) => actividad.propuestas.includes(id)),
    dias: DIAS.filter((dia) => actividad.dias.includes(dia)),
    turnos: actividad.modo === "turnos" ? [...actividad.turnos].sort((a, b) => a.desde.localeCompare(b.desde)) : [],
  }))

export const esquemaDeProgramacion = z.object({
  actividades: z
    .array(esquemaDeActividad)
    .max(40, "Hasta 40 actividades.")
    .refine((lista) => new Set(lista.map((item) => item.nombre.toLowerCase())).size === lista.length, "Hay dos actividades con el mismo nombre."),
  aclaracion: z.string().trim().max(400, "La aclaración es muy larga: hasta 400 letras."),
})

export type Programacion = z.output<typeof esquemaDeProgramacion>
export type ActividadProgramada = Programacion["actividades"][number]

const findes: Dia[] = ["Sáb", "Dom", "Feriados"]
const todas: PropuestaDeActividad[] = ["finde", "bungalow", "estudiantil", "deportes"]
const conZapatillas = "Con zapatillas."

function de(nombre: string, grupo: GrupoDeActividad, propuestas: PropuestaDeActividad[], horario: ModoDeHorario | [string, string][], extra: Partial<ActividadProgramada> = {}): ActividadProgramada {
  const turnos = Array.isArray(horario) ? horario.map(([desde, hasta]) => ({ desde, hasta })) : []
  return { nombre, grupo, habilitada: true, propuestas, dias: findes, modo: Array.isArray(horario) ? "turnos" : horario, turnos, edades: "Todas las edades", nota: "", ...extra }
}

/// Los horarios son los del reglamento que ya se mandaba a quien reserva; el catálogo, el
/// de la maqueta del dueño.
export const programacionDeFabrica: Programacion = {
  actividades: [
    de("Kayak", "En el agua", todas, [["11:00", "17:00"]], { nota: "Anotarse en el muelle antes de las 13 h: se reserva horario y embarcación." }),
    de("Stand up y canoas", "En el agua", ["finde", "bungalow", "deportes"], "libre"),
    de("Nado en aguas abiertas", "En el agua", ["finde", "bungalow", "deportes"], "libre", { nota: "Con guardavidas: coordinar en el muelle." }),
    de("Tirolesa", "En altura", ["finde", "bungalow", "estudiantil"], [["15:00", "16:30"]], { nota: "Una pasada, intransferible. Hacer fila en el mangrullo." }),
    de("Puentes aéreos para chicos", "En altura", ["finde", "bungalow", "estudiantil"], [["11:00", "13:00"], ["17:00", "18:00"]], { edades: "Chicos de 5 a 12", nota: conZapatillas }),
    de("Puentes aéreos para grandes", "En altura", ["finde", "bungalow"], [["16:30", "18:00"]], { edades: "Mayores de 13", nota: conZapatillas }),
    de("Palestra", "En altura", todas, [["11:00", "13:00"], ["17:00", "18:00"]], { nota: conZapatillas }),
    de("Péndulo y puente tibetano", "En altura", ["finde", "bungalow", "estudiantil"], "coordinar"),
    de("Pileta con juegos inflables", "Pileta y playa", ["finde", "bungalow"], [["11:00", "18:00"]], { nota: "Con guardavidas. En temporada de verano." }),
    de("Playa de arena", "Pileta y playa", ["finde", "bungalow"], "libre"),
    de("Fútbol y vóley", "En tierra", ["finde", "bungalow", "estudiantil"], "libre"),
    de("Fútbol tenis y tejo", "En tierra", ["finde", "bungalow"], "libre"),
    de("Caminata", "En tierra", todas, "libre"),
    de("Juegos en el campo", "En tierra", ["finde", "bungalow", "estudiantil"], "libre"),
  ],
  aclaracion:
    "Duchas de 17 a 18.30 h. Los horarios pueden cambiar por clima o seguridad: el personal del Lago te avisa en el día. Campamentos, colegios y Deportes en la naturaleza: los horarios se acuerdan al reservar.",
}

/// Lo guardado, o la de fábrica si no hay nada guardado o quedó vieja.
export function programacionGuardada(valor: unknown): Programacion {
  const leido = esquemaDeProgramacion.safeParse(valor)
  return leido.success ? leido.data : programacionDeFabrica
}

function textoDeHora(valor: string) {
  const [horas, minutos] = valor.split(":")
  return minutos === "00" ? String(Number(horas)) : `${Number(horas)}.${minutos}`
}

export function textoDeHorario(actividad: Pick<ActividadProgramada, "modo" | "turnos">) {
  if (actividad.modo === "libre") return "Libre, durante el día"
  if (actividad.modo === "coordinar" || actividad.turnos.length === 0) return "A coordinar con los profes"
  return actividad.turnos.map(({ desde, hasta }) => (hasta ? `${textoDeHora(desde)} a ${textoDeHora(hasta)} h` : `${textoDeHora(desde)} h`)).join(" y ")
}

export function textoDeDias(dias: readonly Dia[]) {
  const ordenados = DIAS.filter((dia) => dias.includes(dia))
  if (ordenados.length === DIAS.length) return "Todos los días"
  if (ordenados.length === 0) return "Ningún día"
  if (ordenados.length === findes.length && findes.every((dia) => ordenados.includes(dia))) return "Sáb, dom y feriados"
  return ordenados.join(", ")
}

/// Las que se publican en la web: habilitadas y de Finde en familia o Bungalows.
export function horariosParaLaWeb(programacion: Programacion) {
  return programacion.actividades.filter((actividad) => actividad.habilitada && actividad.propuestas.some((id) => conHorariosEnLaWeb.includes(id)))
}

export function incluidasPorPropuesta(programacion: Programacion) {
  return Object.fromEntries(
    PROPUESTAS_DE_ACTIVIDAD.map(({ id }) => [id, programacion.actividades.filter((actividad) => actividad.habilitada && actividad.propuestas.includes(id)).length]),
  ) as Record<PropuestaDeActividad, number>
}
