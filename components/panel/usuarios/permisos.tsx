"use client"

import { Plus } from "lucide-react"
import { useState, useTransition } from "react"

import { cambiarAcceso, cambiarRoles, generarContrasena } from "@/app/panel/usuarios/acciones"
import { confirmar } from "@/components/panel/confirmador"
import { AgregarPersona } from "@/components/panel/usuarios/agregar-persona"
import { botonPrincipal, botonSuave, ContrasenaNueva, ElegirActividades, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import { alternarPermiso, gruposDePermisos } from "@/lib/panel/permisos"
import type { Rol } from "@/lib/panel/roles"
import { cn } from "cn"

export type PersonaVista = { id: string; nombre: string; email: string; roles: Rol[]; actividades: string[]; deshabilitado: boolean }

const colorDeGrupo = { Operación: "bg-panel-naranja", Administración: "bg-panel-verde", Dirección: "bg-panel-tostado" } as const
const columnas = gruposDePermisos.flatMap((grupo) => grupo.columnas)

export function UsuariosYPermisos({ personas, yo }: { personas: PersonaVista[]; yo: string }) {
  const [agregando, setAgregando] = useState(false)
  return (
    <section aria-labelledby="usuarios" className="rounded-3xl bg-white p-5 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p id="usuarios" className="text-sm text-panel-muted">
          Tildá a qué puede entrar cada persona. Si tiene varios, le aparecen todos juntos en el menú.
        </p>
        <button type="button" className={botonPrincipal} onClick={() => setAgregando(true)}>
          <Plus className="size-4" aria-hidden />
          Agregar persona
        </button>
      </header>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[60rem] text-sm">
          <thead>
            <tr>
              <td colSpan={2} />
              {gruposDePermisos.map((grupo) => (
                <th key={grupo.nombre} scope="colgroup" colSpan={grupo.columnas.length} className="px-1 pb-1">
                  <span className={cn("block rounded-t-lg py-1 text-[0.7rem] font-bold tracking-wide text-white uppercase", colorDeGrupo[grupo.nombre])}>{grupo.nombre}</span>
                </th>
              ))}
              <td />
            </tr>
            <tr className="border-b border-panel-line text-xs text-panel-muted">
              <th scope="col" className="py-2 pr-3 text-left font-bold">
                Persona
              </th>
              <th scope="col" className="py-2 pr-3 text-left font-bold">
                Usuario
              </th>
              {columnas.map((columna) => (
                <th key={columna.rol} scope="col" className="w-20 px-1 py-2 text-center leading-tight font-bold">
                  {columna.nombre}
                </th>
              ))}
              <th scope="col">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-panel-line">
            {personas.map((persona) => (
              <FilaDePersona key={`${persona.id}:${persona.roles.join()}:${persona.actividades.join()}:${persona.deshabilitado}`} persona={persona} soyYo={persona.id === yo} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-panel-muted">
        Cada uno entra con su usuario y contraseña y ve solo lo que tiene tildado. Dirección ve todo y es la única que puede dar permisos. Cada cambio queda en Actividad del equipo.
      </p>

      <AgregarPersona abierta={agregando} onCerrar={() => setAgregando(false)} />
    </section>
  )
}

function FilaDePersona({ persona, soyYo }: { persona: PersonaVista; soyYo: boolean }) {
  const [roles, setRoles] = useState(persona.roles)
  const [eligiendo, setEligiendo] = useState<string[] | null>(null)
  const [contrasena, setContrasena] = useState<string | null>(null)
  const [pendiente, iniciar] = useTransition()
  const esDireccion = roles.includes("admin")

  function guardar(siguientes: Rol[], actividades: string[]) {
    const anteriores = roles
    setRoles(siguientes)
    iniciar(async () => {
      const resultado = await conAviso(() => cambiarRoles(persona.id, siguientes, actividades), `Listo, se guardaron los permisos de ${persona.nombre}.`)
      if (!resultado.ok) setRoles(anteriores)
      else setEligiendo(null)
    })
  }

  function alternar(rol: Rol) {
    const siguientes = alternarPermiso(roles, rol)
    // Sin ningún permiso no puede quedar: se espera a que tilde otro antes de guardar.
    if (siguientes.length === 0) return setRoles([])
    if (rol === "profesor" && siguientes.includes("profesor") && persona.actividades.length === 0) return setEligiendo([])
    guardar(siguientes, persona.actividades)
  }

  return (
    <tr className={cn(persona.deshabilitado && "opacity-60")}>
      <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap">
        {persona.nombre}
        {soyYo ? <span className="ml-1.5 text-xs text-panel-muted">(vos)</span> : null}
        {persona.deshabilitado ? <span className="ml-2 rounded-full bg-panel px-2 py-0.5 text-xs text-panel-muted">Sin acceso</span> : null}
      </th>
      <td className="py-3 pr-3 text-panel-muted">
        {persona.email}
        {roles.length === 0 ? (
          <span role="status" className="block text-xs font-semibold text-panel-tostado">
            Tildá a qué entra para guardar
          </span>
        ) : null}
      </td>
      {columnas.map((columna) => {
        const incluido = esDireccion && columna.rol !== "admin"
        const bloqueado = pendiente || incluido || (soyYo && columna.rol === "admin")
        return (
          <td key={columna.rol} className="px-1 py-3 text-center">
            <input
              type="checkbox"
              aria-label={`${columna.nombre} para ${persona.nombre}`}
              className="size-5 accent-panel-naranja disabled:opacity-50"
              checked={incluido || roles.includes(columna.rol)}
              disabled={bloqueado}
              onChange={() => alternar(columna.rol)}
            />
          </td>
        )
      })}
      <td className="py-3 pl-3">
        <div className="flex justify-end gap-2 whitespace-nowrap">
          {roles.includes("profesor") ? (
            <button type="button" className={botonSuave} disabled={pendiente} onClick={() => setEligiendo(persona.actividades)}>
              Actividades
            </button>
          ) : null}
          <button
            type="button"
            className={botonSuave}
            disabled={pendiente}
            onClick={async () => {
              if (!(await confirmar(`¿Generar una contraseña nueva para ${persona.nombre}? La actual deja de funcionar.`, { aceptar: "Generar contraseña" }))) return
              iniciar(async () => {
                const resultado = await conAviso(() => generarContrasena(persona.id), `Listo, la contraseña anterior de ${persona.nombre} dejó de funcionar.`)
                if (resultado.ok && resultado.password) setContrasena(resultado.password)
              })
            }}
          >
            Clave
          </button>
          {soyYo ? null : (
            <button
              type="button"
              className={botonSuave}
              disabled={pendiente}
              onClick={() =>
                iniciar(async () => {
                  await conAviso(() => cambiarAcceso(persona.id, persona.deshabilitado), persona.deshabilitado ? `${persona.nombre} puede volver a entrar al panel.` : `${persona.nombre} ya no puede entrar al panel.`)
                })
              }
            >
              {persona.deshabilitado ? "Devolver acceso" : "Quitar acceso"}
            </button>
          )}
        </div>
        <Ventana abierta={contrasena !== null} onCerrar={() => setContrasena(null)} titulo={`Clave de ${persona.nombre}`}>
          {contrasena ? <ContrasenaNueva email={persona.email} password={contrasena} /> : null}
        </Ventana>
        <Ventana abierta={eligiendo !== null} onCerrar={() => setEligiendo(null)} titulo={`Actividades de ${persona.nombre}`} descripcion="Las que tiene a cargo: le aparecen en Actividades.">
          {eligiendo ? (
            <>
              <ElegirActividades elegidas={eligiendo} onChange={setEligiendo} prefijo={persona.id} />
              <button type="button" className={cn(botonPrincipal, "w-full")} disabled={pendiente || eligiendo.length === 0} onClick={() => guardar(alternarPermiso(roles.filter((rol) => rol !== "profesor"), "profesor"), eligiendo)}>
                Guardar
              </button>
            </>
          ) : null}
        </Ventana>
      </td>
    </tr>
  )
}
