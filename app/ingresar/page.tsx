import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { FormularioIngreso } from "@/app/ingresar/formulario"
import { Foto } from "@/components/foto"
import { LogoMark } from "@/components/logo-mark"
import { sesionActual } from "@/lib/panel/sesion"

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
}

export default async function IngresarPage() {
  if (await sesionActual()) redirect("/panel")

  return (
    <main className="grid min-h-svh bg-foam text-ink lg:grid-cols-2">
      <div className="relative h-56 overflow-hidden bg-[#2f5d3a] sm:h-72 lg:h-auto">
        <Foto src="/login-garza.jpg" alt="" sizes="(min-width: 1024px) 50vw, 100vw" prioridad className="absolute inset-0 size-full object-cover object-[45%_center]" />
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(160deg,rgba(47,93,58,0.1),rgba(47,93,58,0.25)_50%,rgba(35,64,43,0.75))]" />
        <Link
          href="/"
          className="absolute top-5 left-5 inline-flex h-10 items-center gap-2 rounded-full bg-white/85 px-4 text-sm font-semibold backdrop-blur hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Volver al sitio
        </Link>
        <p className="font-display absolute right-6 bottom-6 left-6 hidden max-w-md text-3xl leading-tight tracking-tight text-white drop-shadow lg:block">
          Aventura y descanso entre amigos y familia.
        </p>
      </div>

      <div className="flex items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-[23rem]">
          <LogoMark priority className="size-20" />
          <h1 className="font-display mt-6 text-4xl tracking-tight">Lago La Candelaria</h1>
          <p className="mt-1 text-text-muted">Panel de administración</p>
          <FormularioIngreso />
          <p className="mt-6 text-sm text-text-muted">¿No tenés usuario o te olvidaste la clave? Pedíselo a Dirección.</p>
        </div>
      </div>
    </main>
  )
}
