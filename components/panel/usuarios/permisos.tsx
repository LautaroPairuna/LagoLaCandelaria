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

// Each group is a solid colored bar over its columns, with a vertical divider where it starts.
const colorDeGrupo = { Operación: "bg-panel-naranja", Administración: "bg-panel-verde", Dirección: "bg-panel-tostado" } as const
const columnas = gruposDePermisos.flatMap((grupo) => grupo.columnas)
const empiezaGrupo = new Set(gruposDePermisos.map((grupo) => grupo.columnas[0].rol))
const divisor = (rol: Rol) => empiezaGrupo.has(rol) && "border-l border-panel-line"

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

      {/* On small screens each person is a card with the permissions grouped; from md up, a table. */}
      <ul className="mt-4 divide-y divide-panel-line md:hidden">
        {personas.map((persona) => (
          <TarjetaDePersona key={clave(persona)} persona={persona} soyYo={persona.id === yo} />
        ))}
      </ul>
      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[60rem] text-sm">
          <thead>
            <tr>
              <td colSpan={2} />
              {gruposDePermisos.map((grupo) => (
                <th key={grupo.nombre} scope="colgroup" colSpan={grupo.columnas.length} className="px-1 pb-0">
                  <span className={cn("block rounded-t-lg px-2 py-1.5 text-xs font-bold tracking-[0.1em] text-white uppercase", colorDeGrupo[grupo.nombre])}>{grupo.nombre}</span>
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
                <th key={columna.rol} scope="col" className={cn("px-1 py-2 text-center align-bottom leading-tight font-semibold", columna.rol === "admin" ? "min-w-24" : "w-20", divisor(columna.rol))}>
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
              <FilaDePersona key={clave(persona)} persona={persona} soyYo={persona.id === yo} />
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

// Remounts a person's row when the server's data changes, so the optimistic state starts over.
const clave = (persona: PersonaVista) => `${persona.id}:${persona.roles.join()}:${persona.actividades.join()}:${persona.deshabilitado}`

type Permisos = ReturnType<typeof usePermisos>

/// The state behind one person's permissions, shared by the table row and the card.
function usePermisos(persona: PersonaVista, soyYo: boolean) {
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

  // Dirección already includes every other permission, and nobody can take it from themselves.
  const casilla = (rol: Rol) => {
    const incluido = esDireccion && rol !== "admin"
    return { marcada: incluido || roles.includes(rol), bloqueada: pendiente || incluido || (soyYo && rol === "admin") }
  }

  return { persona, soyYo, roles, eligiendo, setEligiendo, contrasena, setContrasena, pendiente, iniciar, guardar, alternar, casilla }
}

function FilaDePersona({ persona, soyYo }: { persona: PersonaVista; soyYo: boolean }) {
  const permisos = usePermisos(persona, soyYo)
  return (
    <tr className={cn(persona.deshabilitado && "opacity-60")}>
      <th scope="row" className="py-3 pr-3 text-left font-semibold whitespace-nowrap">
        <NombreDePersona persona={persona} soyYo={soyYo} />
      </th>
      <td className="py-3 pr-3 text-panel-muted">
        {persona.email}
        <SinPermisos roles={permisos.roles} />
      </td>
      {columnas.map((columna) => {
        const { marcada, bloqueada } = permisos.casilla(columna.rol)
        return (
          <td key={columna.rol} className={cn("px-1 py-3 text-center", divisor(columna.rol))}>
            <input
              type="checkbox"
              aria-label={`${columna.nombre} para ${persona.nombre}`}
              className="size-5 accent-panel-naranja disabled:opacity-50"
              checked={marcada}
              disabled={bloqueada}
              onChange={() => permisos.alternar(columna.rol)}
            />
          </td>
        )
      })}
      <td className="py-3 pl-2">
        <AccionesDePersona permisos={permisos} className="justify-end whitespace-nowrap" />
      </td>
    </tr>
  )
}

function TarjetaDePersona({ persona, soyYo }: { persona: PersonaVista; soyYo: boolean }) {
  const permisos = usePermisos(persona, soyYo)
  return (
    <li className={cn("py-4", persona.deshabilitado && "opacity-60")}>
      <p className="font-semibold">
        <NombreDePersona persona={persona} soyYo={soyYo} />
      </p>
      <p className="truncate text-sm text-panel-muted">{persona.email}</p>
      <SinPermisos roles={permisos.roles} />
      <div className="mt-3 space-y-3">
        {gruposDePermisos.map((grupo) => (
          <fieldset key={grupo.nombre}>
            <legend className={cn("rounded-md px-2 py-0.5 text-[0.65rem] font-bold tracking-[0.1em] text-white uppercase", colorDeGrupo[grupo.nombre])}>{grupo.nombre}</legend>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {grupo.columnas.map((columna) => {
                const { marcada, bloqueada } = permisos.casilla(columna.rol)
                return (
                  <label
                    key={columna.rol}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm has-[:disabled]:opacity-60",
                      marcada ? "border-panel-naranja bg-panel-claro/60 font-semibold" : "border-panel-line",
                    )}
                  >
                    <input type="checkbox" className="size-4 accent-panel-naranja" checked={marcada} disabled={bloqueada} onChange={() => permisos.alternar(columna.rol)} />
                    {columna.nombre}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <AccionesDePersona permisos={permisos} className="mt-3 flex-wrap" />
    </li>
  )
}

function NombreDePersona({ persona, soyYo }: { persona: PersonaVista; soyYo: boolean }) {
  return (
    <>
      {persona.nombre}
      {soyYo ? <span className="ml-1.5 text-xs font-normal text-panel-muted">(vos)</span> : null}
      {persona.deshabilitado ? <span className="ml-2 rounded-full bg-panel px-2 py-0.5 text-xs font-normal text-panel-muted">Sin acceso</span> : null}
    </>
  )
}

function SinPermisos({ roles }: { roles: Rol[] }) {
  return roles.length === 0 ? (
    <span role="status" className="block text-xs font-semibold text-panel-tostado">
      Tildá a qué entra para guardar
    </span>
  ) : null
}

function AccionesDePersona({ permisos, className }: { permisos: Permisos; className?: string }) {
  const { persona, soyYo, roles, eligiendo, setEligiendo, contrasena, setContrasena, pendiente, iniciar, guardar } = permisos
  return (
    <div className={cn("flex gap-1.5", className)}>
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
    </div>
  )
}
