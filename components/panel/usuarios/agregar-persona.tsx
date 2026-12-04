"use client"

import { useState, useTransition, type FormEvent } from "react"

import { crearUsuario } from "@/app/panel/usuarios/acciones"
import { botonPrincipal, campo, ContrasenaNueva, ElegirActividades, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import { alternarPermiso, gruposDePermisos } from "@/lib/panel/permisos"
import type { Rol } from "@/lib/panel/roles"
import { cn } from "cn"

export function AgregarPersona({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  const [roles, setRoles] = useState<Rol[]>([])
  const [actividades, setActividades] = useState<string[]>([])
  const [creado, setCreado] = useState<{ email: string; password: string } | null>(null)
  const [pendiente, iniciar] = useTransition()

  function cerrar() {
    setRoles([])
    setActividades([])
    setCreado(null)
    onCerrar()
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const nombre = String(datos.get("nombre")).trim()
    const email = String(datos.get("email")).trim()
    iniciar(async () => {
      const resultado = await conAviso(() => crearUsuario({ nombre, email, roles, actividades }), `Listo, ${nombre} ya tiene usuario.`)
      if (resultado.ok && resultado.password) setCreado({ email, password: resultado.password })
    })
  }

  return (
    <Ventana abierta={abierta} onCerrar={cerrar} titulo="Agregar persona" descripcion="Le creamos el usuario y te mostramos su contraseña para que se la pases.">
      {creado ? (
        <>
          <ContrasenaNueva email={creado.email} password={creado.password} />
          <button type="button" className={botonPrincipal} onClick={cerrar}>
            Listo
          </button>
        </>
      ) : (
        <form onSubmit={enviar} className="space-y-4">
          <label className="block text-sm font-semibold">
            Nombre
            <input name="nombre" required autoComplete="off" className={campo} />
          </label>
          <label className="block text-sm font-semibold">
            Correo
            <input name="email" type="email" required autoComplete="off" className={campo} />
          </label>
          {gruposDePermisos.map((grupo) => (
            <fieldset key={grupo.nombre}>
              <legend className="text-sm font-semibold">{grupo.nombre}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {grupo.columnas.map((columna) => {
                  const activa = roles.includes(columna.rol)
                  return (
                    <label
                      key={columna.rol}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-panel-naranja",
                        activa ? "border-panel-naranja bg-panel-claro text-panel-tostado" : "border-panel-line text-panel-muted hover:border-panel-muted",
                      )}
                    >
                      <input type="checkbox" className="sr-only" checked={activa} onChange={() => setRoles(alternarPermiso(roles, columna.rol))} />
                      {columna.nombre}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
          {roles.includes("profesor") ? <ElegirActividades elegidas={actividades} onChange={setActividades} prefijo="nueva" /> : null}
          <button type="submit" disabled={pendiente || roles.length === 0} className={cn(botonPrincipal, "w-full")}>
            {pendiente ? "Creando…" : "Crear usuario"}
          </button>
        </form>
      )}
    </Ventana>
  )
}
