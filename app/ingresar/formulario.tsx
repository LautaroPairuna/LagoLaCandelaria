"use client"

import { useActionState, useEffect } from "react"

import { ingresar, type EstadoIngreso } from "@/app/ingresar/acciones"
import { avisarError } from "@/lib/avisos"

const campo =
  "mt-1.5 block h-12 w-full rounded-xl border border-ink/15 bg-white px-4 font-normal placeholder:text-ink/35 focus-visible:border-orange focus-visible:outline-2 focus-visible:outline-orange/30 aria-[invalid=true]:border-[#b3261e]"

export function FormularioIngreso() {
  const [estado, accion, enviando] = useActionState<EstadoIngreso, FormData>(ingresar, {})

  useEffect(() => {
    if (estado.error) avisarError(estado.error)
  }, [estado])

  return (
    <form action={accion} className="mt-7 space-y-4">
      <label className="block text-sm font-semibold">
        Correo
        <input id="email" name="email" type="email" autoComplete="username" required aria-invalid={Boolean(estado.error)} placeholder="tu@correo.com" className={campo} />
      </label>
      <label className="block text-sm font-semibold">
        Contraseña
        <input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(estado.error)} placeholder="Tu contraseña" className={campo} />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="mt-2 h-12 w-full rounded-full bg-orange text-base font-extrabold text-sobre-naranja shadow-[0_10px_24px_rgba(244,122,31,0.35)] transition hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange disabled:opacity-70"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  )
}
