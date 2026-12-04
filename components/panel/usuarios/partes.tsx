"use client"

import { Copy } from "lucide-react"
import type { ReactNode } from "react"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { avisarError, avisarExito } from "@/lib/avisos"
import { actividadesConProfesor } from "@/lib/panel/actividades"
import { cn } from "cn"

export const campo = "mt-1.5 block h-11 w-full rounded-xl border border-panel-line bg-white px-3 font-normal focus-visible:border-panel-naranja focus-visible:outline-2 focus-visible:outline-panel-naranja/30"
export const botonPrincipal = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-panel-naranja px-5 text-sm font-bold text-white hover:bg-panel-tostado disabled:opacity-60"
export const botonSuave = "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-panel-line bg-white px-4 text-sm font-semibold hover:border-panel-muted disabled:opacity-60"

export function Ventana({ abierta, onCerrar, titulo, descripcion, children }: { abierta: boolean; onCerrar: () => void; titulo: string; descripcion?: string; children: ReactNode }) {
  return (
    <Dialog open={abierta} onOpenChange={(abrir) => (abrir ? null : onCerrar())}>
      <DialogContent className="max-h-[90svh] gap-5 overflow-y-auto rounded-3xl bg-white p-6 text-base text-panel-ink sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-tight">{titulo}</DialogTitle>
          {descripcion ? <DialogDescription className="text-sm text-panel-muted">{descripcion}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function ElegirActividades({ elegidas, onChange, prefijo }: { elegidas: string[]; onChange: (actividades: string[]) => void; prefijo: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">Actividades a cargo</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {actividadesConProfesor.map((actividad) => {
          const activa = elegidas.includes(actividad.slug)
          return (
            <label
              key={actividad.slug}
              htmlFor={`${prefijo}-act-${actividad.slug}`}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-panel-naranja",
                activa ? "border-panel-naranja bg-panel-claro text-panel-tostado" : "border-panel-line bg-white text-panel-muted hover:border-panel-muted",
              )}
            >
              <input
                id={`${prefijo}-act-${actividad.slug}`}
                type="checkbox"
                className="sr-only"
                checked={activa}
                onChange={() => onChange(activa ? elegidas.filter((item) => item !== actividad.slug) : [...elegidas, actividad.slug])}
              />
              {actividad.nombre}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function ContrasenaNueva({ email, password }: { email: string; password: string }) {
  return (
    <div role="status" className="rounded-2xl bg-panel-claro p-4 text-sm">
      <p className="font-semibold">Contraseña para {email}</p>
      <p className="mt-0.5 text-panel-muted">Se muestra una sola vez: pasala por un mensaje privado.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-xl bg-white px-3 py-2 font-mono text-base">{password}</code>
        <button
          type="button"
          className={botonSuave}
          onClick={() =>
            navigator.clipboard.writeText(password).then(
              () => avisarExito("Contraseña copiada. Pegala en un mensaje privado."),
              () => avisarError("El navegador no nos dejó copiar. Seleccioná la contraseña y copiala a mano."),
            )
          }
        >
          <Copy className="size-4" aria-hidden />
          Copiar
        </button>
      </div>
    </div>
  )
}

export function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase())
    .join("")
}
