import type { Metadata } from "next"
import { MapPin } from "lucide-react"
import { redirect } from "next/navigation"

import { Foto } from "@/components/foto"
import { PortalesInicio } from "@/components/portales-inicio"
import { VideoFondo } from "@/components/video-fondo"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { seoDeInicio } from "@/lib/seo"

export const metadata: Metadata = seoDeInicio()

const parametrosDeReserva = ["propuesta", "opcion", "visita", "interes"]

// Los enlaces viejos abrían la reserva en la portada (/?propuesta=...#como-reservar):
// /reserva valida la propuesta y los lleva a Propuestas.
export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams
  const reserva = new URLSearchParams()
  for (const clave of parametrosDeReserva) {
    const valor = params[clave]
    const primero = Array.isArray(valor) ? valor[0] : valor
    if (primero) reserva.set(clave, primero)
  }
  if (reserva.size > 0) redirect(`/reserva?${reserva.toString()}`)

  const { inicio } = await contenidoDelSitio()
  return (
    <main>
      <section className="hero-on-video relative flex min-h-svh flex-col overflow-hidden text-cream">
        <Foto
          src={inicio.videoPortada.poster}
          alt=""
          prioridad
          sizes="100vw"
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
        <VideoFondo
          src={inicio.videoPortada.src}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
        <div aria-hidden className="hero-video-shade pointer-events-none absolute inset-0" />
        <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col items-center justify-center px-5 pt-24 pb-12 text-center md:px-8">
          <div className="rise">
            <h1 className="rise-visible font-display mx-auto max-w-4xl text-[clamp(2.4rem,6vw,5.2rem)] leading-[0.98] tracking-[-0.03em] text-cream">
              {inicio.titulo}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg font-semibold text-balance text-cream drop-shadow-[0_2px_10px_rgba(20,25,20,0.65)] sm:mt-6 sm:text-xl">
              <MapPin className="mr-1.5 inline size-5 align-[-0.18em]" aria-hidden />
              {inicio.subtitulo}
            </p>
            <div className="mt-8 sm:mt-10">
              <PortalesInicio />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
