"use client"

import { ExternalLink, Plus, X } from "lucide-react"
import { Fragment, useRef, useState, type FormEvent } from "react"

import { guardarProgramacion } from "@/app/panel/programacion/acciones"
import { confirmar } from "@/components/panel/confirmador"
import { botonPrincipal, botonSuave, campo, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import {
  DIAS,
  EDADES,
  GRUPOS_DE_ACTIVIDAD,
  incluidasPorPropuesta,
  PROPUESTAS_DE_ACTIVIDAD,
  textoDeDias,
  textoDeHorario,
  type ActividadProgramada,
  type GrupoDeActividad,
  type Programacion,
} from "@/lib/contenido/programacion"
import { cn } from "cn"

type Guardar = (siguiente: Programacion, aviso: string) => Promise<boolean>

export function TablaDeProgramacion({ inicial, version }: { inicial: Programacion; version: string | null }) {
  const [programacion, setProgramacion] = useState(inicial)
  const [editando, setEditando] = useState<string | null>(null)
  // Se guarda de a un cambio: mientras uno está en camino la tabla no acepta otro, así lo
  // que se ve es siempre lo guardado o lo que se está guardando.
  const [guardando, setGuardando] = useState(false)
  const ocupado = useRef(false)
  const versionVista = useRef(version)

  const guardar: Guardar = async (siguiente, aviso) => {
    if (ocupado.current) return false
    ocupado.current = true
    setGuardando(true)
    const anterior = programacion
    setProgramacion(siguiente)
    const resultado = await conAviso(() => guardarProgramacion(siguiente, versionVista.current, aviso), aviso)
    if (resultado.ok) {
      versionVista.current = resultado.version
      setProgramacion(resultado.programacion)
    } else setProgramacion(anterior)
    ocupado.current = false
    setGuardando(false)
    return resultado.ok
  }

  // Si cambia de grupo pasa al final del nuevo, para que la tabla siga agrupada.
  const cambiar = (indice: number, cambios: Partial<ActividadProgramada>, aviso: string) => {
    const actual = programacion.actividades[indice]
    const cambiada = { ...actual, ...cambios }
    const resto = programacion.actividades.filter((_, i) => i !== indice)
    const posicion =
      cambiada.grupo === actual.grupo ? indice : resto.findLastIndex((actividad) => GRUPOS_DE_ACTIVIDAD.indexOf(actividad.grupo) <= GRUPOS_DE_ACTIVIDAD.indexOf(cambiada.grupo)) + 1
    return guardar({ ...programacion, actividades: [...resto.slice(0, posicion), cambiada, ...resto.slice(posicion)] }, aviso)
  }

  const indiceEditando = editando === null ? -1 : programacion.actividades.findIndex((actividad) => actividad.nombre === editando)

  const totales = incluidasPorPropuesta(programacion)
  const columnas = PROPUESTAS_DE_ACTIVIDAD.length + 6

  return (
    <fieldset disabled={guardando} aria-busy={guardando} className="mt-6 min-w-0 space-y-4">
      <section aria-label="Actividades" className="rounded-3xl bg-white p-5 md:p-6">
        <div className="flex justify-end">
          <a href="/propuestas#horarios" target="_blank" rel="noreferrer" className={botonSuave}>
            Ver cómo queda en la web
            <ExternalLink className="size-4" aria-hidden />
          </a>
        </div>
        {/* On small screens each activity is a card; from md up, a table. */}
        <ul className="mt-2 md:hidden">
          {programacion.actividades.map((actividad, indice) => {
            const nuevoGrupo = indice === 0 || programacion.actividades[indice - 1].grupo !== actividad.grupo
            return (
              <Fragment key={actividad.nombre}>
                {nuevoGrupo ? <li className="pt-4 pb-1 text-xs font-bold tracking-wide text-panel-muted">{actividad.grupo.toUpperCase()}</li> : null}
                <li className={cn("border-t border-panel-line py-3", !actividad.habilitada && "text-panel-muted")}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{actividad.nombre}</p>
                    <BotonDeEstado actividad={actividad} onCambiar={(cambios, aviso) => cambiar(indice, cambios, aviso)} />
                  </div>
                  <p className="mt-0.5 text-sm text-panel-muted">
                    {textoDeDias(actividad.dias)} · {textoDeHorario(actividad)}
                  </p>
                  <fieldset className="mt-2">
                    <legend className="text-xs font-semibold text-panel-muted">Incluida en la entrada de</legend>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {PROPUESTAS_DE_ACTIVIDAD.map((propuesta) => {
                        const incluida = actividad.propuestas.includes(propuesta.id)
                        return (
                          <label
                            key={propuesta.id}
                            className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm", incluida ? "border-panel-verde bg-[#e8f0ea] font-semibold" : "border-panel-line")}
                          >
                            <input type="checkbox" checked={incluida} className="size-4 accent-panel-verde" onChange={() => cambiar(indice, ...alternarPropuesta(actividad, propuesta))} />
                            {propuesta.nombre}
                          </label>
                        )
                      })}
                    </div>
                  </fieldset>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <SelectorDeEdades actividad={actividad} onCambiar={(cambios, aviso) => cambiar(indice, cambios, aviso)} />
                    <button type="button" className="text-sm font-semibold whitespace-nowrap text-panel-tostado underline-offset-4 hover:underline" onClick={() => setEditando(actividad.nombre)}>
                      Días y horarios
                    </button>
                  </div>
                </li>
              </Fragment>
            )
          })}
          <li className="border-t-2 border-panel-line pt-3 text-sm">
            <span className="font-bold">Actividades incluidas: </span>
            {PROPUESTAS_DE_ACTIVIDAD.map((propuesta) => `${propuesta.nombre} ${totales[propuesta.id]}`).join(" · ")}
          </li>
        </ul>
        <div className="mt-4 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[60rem] text-sm">
            <thead>
              <tr className="text-xs font-bold text-panel-muted">
                <th colSpan={2} />
                <th colSpan={PROPUESTAS_DE_ACTIVIDAD.length} scope="colgroup" className="pb-1 text-center tracking-wide">
                  INCLUIDA EN LA ENTRADA DE
                </th>
                <th colSpan={4} />
              </tr>
              <tr className="border-b border-panel-line text-left text-xs font-bold text-panel-muted">
                <th scope="col" className="py-2 pr-3">Actividad</th>
                <th scope="col" className="py-2 pr-3 text-center">Estado</th>
                {PROPUESTAS_DE_ACTIVIDAD.map((propuesta) => (
                  <th key={propuesta.id} scope="col" className="px-2 py-2 text-center">
                    {propuesta.nombre}
                  </th>
                ))}
                <th scope="col" className="py-2 pr-3">Días</th>
                <th scope="col" className="py-2 pr-3">Horarios</th>
                <th scope="col" className="py-2 pr-3">Edades</th>
                <th scope="col" className="py-2"><span className="sr-only">Editar</span></th>
              </tr>
            </thead>
            <tbody>
              {programacion.actividades.map((actividad, indice) => {
                const nuevoGrupo = indice === 0 || programacion.actividades[indice - 1].grupo !== actividad.grupo
                return (
                  <Fragment key={actividad.nombre}>
                    {nuevoGrupo ? (
                      <tr>
                        <th colSpan={columnas} scope="colgroup" className="pt-5 pb-1 text-left text-xs font-bold tracking-wide text-panel-muted">
                          {actividad.grupo.toUpperCase()}
                        </th>
                      </tr>
                    ) : null}
                    <tr className={cn("border-t border-panel-line", !actividad.habilitada && "text-panel-muted")}>
                      <th scope="row" className="py-2.5 pr-3 text-left font-semibold">{actividad.nombre}</th>
                      <td className="py-2.5 pr-3 text-center">
                        <BotonDeEstado actividad={actividad} onCambiar={(cambios, aviso) => cambiar(indice, cambios, aviso)} />
                      </td>
                      {PROPUESTAS_DE_ACTIVIDAD.map((propuesta) => {
                        const incluida = actividad.propuestas.includes(propuesta.id)
                        return (
                          <td key={propuesta.id} className="px-2 py-2.5 text-center">
                            <input
                              type="checkbox"
                              checked={incluida}
                              aria-label={`${actividad.nombre} en ${propuesta.nombre}`}
                              className="size-4 accent-panel-verde"
                              onChange={() => cambiar(indice, ...alternarPropuesta(actividad, propuesta))}
                            />
                          </td>
                        )
                      })}
                      <td className="py-2.5 pr-3 text-panel-muted">{textoDeDias(actividad.dias)}</td>
                      <td className="py-2.5 pr-3 text-panel-muted">{textoDeHorario(actividad)}</td>
                      <td className="py-2.5 pr-3">
                        <SelectorDeEdades actividad={actividad} onCambiar={(cambios, aviso) => cambiar(indice, cambios, aviso)} />
                      </td>
                      <td className="py-2.5 text-right">
                        <button type="button" className="text-sm font-semibold whitespace-nowrap text-panel-tostado underline-offset-4 hover:underline" onClick={() => setEditando(actividad.nombre)}>
                          Días y horarios
                        </button>
                      </td>
                    </tr>
                  </Fragment>
                )
              })}
              <tr className="border-t-2 border-panel-line font-bold">
                <th scope="row" className="py-3 pr-3 text-left">Actividades incluidas</th>
                <td />
                {PROPUESTAS_DE_ACTIVIDAD.map((propuesta) => (
                  <td key={propuesta.id} className="py-3 text-center tabular-nums">
                    {totales[propuesta.id]}
                  </td>
                ))}
                <td colSpan={4} />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-panel-muted">
          Tildá en qué propuestas entra cada actividad. Si la ponés <b>En pausa</b> deja de verse en la web. En la web se publican los horarios de Finde en familia y Bungalows; en Estudiantil y
          Deportes se acuerdan al reservar.
        </p>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <AgregarActividad programacion={programacion} guardar={guardar} />
        <Aclaracion programacion={programacion} guardar={guardar} />
      </div>

      {indiceEditando >= 0 ? (
        // Sin key: la ventana se desmonta al cerrarse, y así un guardado que falla no borra lo escrito.
        <EditarActividad
          actividad={programacion.actividades[indiceEditando]}
          onCerrar={() => setEditando(null)}
          onGuardar={async (cambios) => {
            // Al renombrar, la ventana sigue a la actividad con el nombre nuevo mientras se guarda.
            const anterior = editando
            setEditando(cambios.nombre ?? anterior)
            const listo = await cambiar(indiceEditando, cambios, `Se guardó ${cambios.nombre ?? anterior}.`)
            if (!listo) setEditando(anterior)
            return listo
          }}
          onBorrar={() => guardar({ ...programacion, actividades: programacion.actividades.filter((_, i) => i !== indiceEditando) }, `Se borró ${editando}.`)}
        />
      ) : null}
    </fieldset>
  )
}

type Cambiar = (cambios: Partial<ActividadProgramada>, aviso: string) => void

function alternarPropuesta(actividad: ActividadProgramada, propuesta: (typeof PROPUESTAS_DE_ACTIVIDAD)[number]): [Partial<ActividadProgramada>, string] {
  const incluida = actividad.propuestas.includes(propuesta.id)
  return [
    { propuestas: incluida ? actividad.propuestas.filter((id) => id !== propuesta.id) : [...actividad.propuestas, propuesta.id] },
    `${actividad.nombre} ${incluida ? "ya no entra" : "entra"} en ${propuesta.nombre}.`,
  ]
}

function BotonDeEstado({ actividad, onCambiar }: { actividad: ActividadProgramada; onCambiar: Cambiar }) {
  return (
    <button
      type="button"
      aria-pressed={actividad.habilitada}
      aria-label={`${actividad.nombre}: ${actividad.habilitada ? "habilitada" : "en pausa"}`}
      className={cn("shrink-0 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap", actividad.habilitada ? "bg-panel-verde text-white" : "border border-panel-line bg-white text-panel-muted")}
      onClick={() => onCambiar({ habilitada: !actividad.habilitada }, actividad.habilitada ? `${actividad.nombre} quedó en pausa: no se ve en la web.` : `${actividad.nombre} quedó habilitada: se ve en la web.`)}
    >
      {actividad.habilitada ? "Habilitada" : "En pausa"}
    </button>
  )
}

function SelectorDeEdades({ actividad, onCambiar }: { actividad: ActividadProgramada; onCambiar: Cambiar }) {
  return (
    <select
      value={actividad.edades}
      aria-label={`Edades de ${actividad.nombre}`}
      className="h-9 min-w-0 rounded-lg border border-panel-line bg-white px-2 text-sm"
      onChange={(evento) => onCambiar({ edades: evento.target.value as ActividadProgramada["edades"] }, `Edades de ${actividad.nombre}: ${evento.target.value.toLowerCase()}.`)}
    >
      {EDADES.map((edad) => (
        <option key={edad}>{edad}</option>
      ))}
    </select>
  )
}

function AgregarActividad({ programacion, guardar }: { programacion: Programacion; guardar: Guardar }) {
  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    const nombre = String(datos.get("nombre")).trim()
    const grupo = String(datos.get("grupo")) as GrupoDeActividad
    // Va al final de su grupo, para que la tabla siga agrupada.
    const despues = programacion.actividades.findLastIndex((actividad) => GRUPOS_DE_ACTIVIDAD.indexOf(actividad.grupo) <= GRUPOS_DE_ACTIVIDAD.indexOf(grupo)) + 1
    const nueva: ActividadProgramada = { nombre, grupo, habilitada: true, propuestas: ["finde", "bungalow"], dias: ["Sáb", "Dom", "Feriados"], modo: "coordinar", turnos: [], edades: "Todas las edades", nota: "" }
    const actividades = [...programacion.actividades.slice(0, despues), nueva, ...programacion.actividades.slice(despues)]
    if (await guardar({ ...programacion, actividades }, `Se agregó ${nombre}.`)) formulario.reset()
  }

  return (
    <form onSubmit={enviar} className="rounded-3xl bg-white p-5">
      <h2 className="font-semibold">Agregar actividad</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <input name="nombre" required maxLength={60} placeholder="Ej.: Arquería" autoComplete="off" aria-label="Nombre de la actividad" className={cn(campo, "mt-0 min-w-0 flex-1")} />
        <select name="grupo" aria-label="Grupo" className={cn(campo, "mt-0 w-auto")}>
          {GRUPOS_DE_ACTIVIDAD.map((grupo) => (
            <option key={grupo}>{grupo}</option>
          ))}
        </select>
        <button type="submit" className={botonPrincipal}>
          <Plus className="size-4" aria-hidden />
          Agregar
        </button>
      </div>
    </form>
  )
}

function Aclaracion({ programacion, guardar }: { programacion: Programacion; guardar: Guardar }) {
  const [texto, setTexto] = useState(programacion.aclaracion)
  return (
    <label className="block rounded-3xl bg-white p-5 font-semibold">
      Aclaración que se ve abajo de los horarios
      <textarea
        value={texto}
        rows={3}
        maxLength={400}
        className={cn(campo, "h-auto py-2")}
        onChange={(evento) => setTexto(evento.target.value)}
        onBlur={() => (texto.trim() === programacion.aclaracion ? null : guardar({ ...programacion, aclaracion: texto.trim() }, "Se guardó la aclaración."))}
      />
    </label>
  )
}

function EditarActividad({
  actividad,
  onCerrar,
  onGuardar,
  onBorrar,
}: {
  actividad: ActividadProgramada
  onCerrar: () => void
  onGuardar: (cambios: Partial<ActividadProgramada>) => Promise<boolean>
  onBorrar: () => Promise<boolean>
}) {
  const [borrador, setBorrador] = useState(actividad)
  const [desde, setDesde] = useState("10:00")
  const [hasta, setHasta] = useState("")
  const [guardando, setGuardando] = useState(false)
  const cambiar = (cambios: Partial<ActividadProgramada>) => setBorrador((actual) => ({ ...actual, ...cambios }))

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setGuardando(true)
    const listo = await onGuardar({ ...borrador, nombre: borrador.nombre.trim(), nota: borrador.nota.trim() })
    setGuardando(false)
    if (listo) onCerrar()
  }

  async function borrar() {
    if (!(await confirmar(`¿Borrar ${actividad.nombre} de la programación?`, { aceptar: "Borrar actividad", peligro: true }))) return
    if (await onBorrar()) onCerrar()
  }

  return (
    <Ventana abierta onCerrar={onCerrar} titulo={actividad.nombre}>
      <form onSubmit={enviar} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Nombre
            <input value={borrador.nombre} required maxLength={60} onChange={(evento) => cambiar({ nombre: evento.target.value })} className={campo} />
          </label>
          <label className="block text-sm font-semibold">
            Grupo
            <select value={borrador.grupo} onChange={(evento) => cambiar({ grupo: evento.target.value as GrupoDeActividad })} className={campo}>
              {GRUPOS_DE_ACTIVIDAD.map((grupo) => (
                <option key={grupo}>{grupo}</option>
              ))}
            </select>
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Días</legend>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {DIAS.map((dia) => {
              const elegido = borrador.dias.includes(dia)
              return (
                <button
                  key={dia}
                  type="button"
                  aria-pressed={elegido}
                  className={cn("h-9 rounded-full px-3 text-sm font-semibold", elegido ? "bg-panel-verde text-white" : "border border-panel-line bg-white")}
                  onClick={() => cambiar({ dias: elegido ? borrador.dias.filter((item) => item !== dia) : DIAS.filter((item) => item === dia || borrador.dias.includes(item)) })}
                >
                  {dia}
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Horario</legend>
          <div className="mt-1.5 flex flex-wrap gap-4 text-sm">
            {(
              [
                ["turnos", "En horarios fijos"],
                ["libre", "Libre, durante el día"],
                ["coordinar", "A coordinar con los profes"],
              ] as const
            ).map(([modo, nombre]) => (
              <label key={modo} className="flex items-center gap-2">
                <input type="radio" name="modo" checked={borrador.modo === modo} className="accent-panel-verde" onChange={() => cambiar({ modo })} />
                {nombre}
              </label>
            ))}
          </div>
          {borrador.modo === "turnos" ? (
            <div className="mt-3 space-y-2">
              {borrador.turnos.length ? (
                <ul className="flex flex-wrap gap-2">
                  {borrador.turnos.map((turno, indice) => (
                    <li key={`${turno.desde}-${turno.hasta}-${indice}`} className="flex items-center gap-1 rounded-full bg-panel px-3 py-1 text-sm font-semibold">
                      {textoDeHorario({ modo: "turnos", turnos: [turno] })}
                      <button type="button" aria-label="Quitar este horario" className="rounded-full p-0.5 hover:bg-panel-line" onClick={() => cambiar({ turnos: borrador.turnos.filter((_, i) => i !== indice) })}>
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-panel-muted">Todavía no tiene horarios.</p>
              )}
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <input type="time" value={desde} aria-label="Desde" onChange={(evento) => setDesde(evento.target.value)} className={cn(campo, "mt-0 w-auto")} />
                a
                <input type="time" value={hasta} aria-label="Hasta (opcional)" onChange={(evento) => setHasta(evento.target.value)} className={cn(campo, "mt-0 w-auto")} />
                <button
                  type="button"
                  disabled={!desde || borrador.turnos.length >= 4 || (hasta !== "" && hasta <= desde)}
                  className={botonSuave}
                  onClick={() => cambiar({ turnos: [...borrador.turnos, { desde, hasta }].sort((a, b) => a.desde.localeCompare(b.desde)) })}
                >
                  <Plus className="size-4" aria-hidden />
                  Horario
                </button>
              </div>
            </div>
          ) : null}
        </fieldset>

        <label className="block text-sm font-semibold">
          Aclaración (opcional)
          <input value={borrador.nota} maxLength={160} placeholder="Ej.: con guardavidas" onChange={(evento) => cambiar({ nota: evento.target.value })} className={campo} />
        </label>

        <p className="rounded-2xl bg-panel px-4 py-3 text-sm">
          En la web: <b>{borrador.nombre || "—"}</b> · {textoDeHorario(borrador)} · {borrador.edades.toLowerCase()} · {textoDeDias(borrador.dias).toLowerCase()}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" disabled={guardando} className={cn(botonSuave, "text-[#b3261e]")} onClick={borrar}>
            Borrar
          </button>
          <button type="submit" disabled={guardando || (borrador.modo === "turnos" && borrador.turnos.length === 0)} className={botonPrincipal}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
    </Ventana>
  )
}
