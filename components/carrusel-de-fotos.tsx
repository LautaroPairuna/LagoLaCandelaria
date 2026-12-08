"use client"

import Autoplay from "embla-carousel-autoplay"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useState, type KeyboardEvent } from "react"

import { Foto } from "@/components/foto"
import type { Photo } from "@/lib/categories"
import { cn } from "cn"

const INTERVALO_MS = 5000

/// Carrusel de fotos sobre Embla: se arrastra con el dedo, con flechas, puntos arriba a la
/// derecha y teclado. El avance automático es opcional y se corta con el primer gesto.
export function CarruselDeFotos({
  fotos,
  sizes,
  etiqueta = "Fotos",
  className,
  prioridad = false,
  autoavance = false,
  controles = "arriba",
}: {
  fotos: Photo[]
  sizes: string
  etiqueta?: string
  className?: string
  prioridad?: boolean
  autoavance?: boolean
  /// "arriba": puntos arriba a la derecha y flechas a los lados. "abajo": todo agrupado abajo a la derecha.
  controles?: "arriba" | "abajo"
}) {
  const total = fotos.length
  const [visor, embla] = useEmblaCarousel(
    { loop: true, active: total > 1 },
    autoavance && total > 1 ? [Autoplay({ delay: INTERVALO_MS, stopOnInteraction: true })] : [],
  )
  const [actual, setActual] = useState(0)

  // Embla es el reloj externo: el efecto solo se suscribe y se limpia.
  useEffect(() => {
    if (!embla) return
    const alElegir = () => setActual(embla.selectedScrollSnap())
    embla.on("select", alElegir)
    embla.on("reInit", alElegir)
    return () => {
      embla.off("select", alElegir)
      embla.off("reInit", alElegir)
    }
  }, [embla])

  useEffect(() => {
    if (!embla || !autoavance) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) embla.plugins().autoplay?.stop()
  }, [embla, autoavance])

  function irA(indice: number) {
    embla?.scrollTo(indice)
  }

  function alTeclear(evento: KeyboardEvent) {
    if (evento.key !== "ArrowLeft" && evento.key !== "ArrowRight") return
    evento.preventDefault()
    embla?.plugins().autoplay?.stop()
    if (evento.key === "ArrowRight") embla?.scrollNext()
    else embla?.scrollPrev()
  }

  const flecha =
    "z-10 grid size-9 place-items-center rounded-full bg-white/80 text-ink shadow-sm backdrop-blur-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"

  const abajo = controles === "abajo"
  const posicionFlecha = (lado: "left-3" | "right-3") => (abajo ? "relative" : cn("absolute top-1/2 -translate-y-1/2", lado))
  const anterior = (
    <button
      type="button"
      aria-label="Foto anterior"
      onClick={() => {
        embla?.plugins().autoplay?.stop()
        embla?.scrollPrev()
      }}
      className={cn(flecha, posicionFlecha("left-3"))}
    >
      <ChevronLeft className="size-5" aria-hidden />
    </button>
  )
  const siguiente = (
    <button
      type="button"
      aria-label="Foto siguiente"
      onClick={() => {
        embla?.plugins().autoplay?.stop()
        embla?.scrollNext()
      }}
      className={cn(flecha, posicionFlecha("right-3"))}
    >
      <ChevronRight className="size-5" aria-hidden />
    </button>
  )
  const puntos = (
    <div className={cn("z-10 flex items-center gap-1 rounded-full bg-black/25 px-2 py-1.5 backdrop-blur-sm", !abajo && "absolute top-3 right-3")}>
      {fotos.map((foto, indice) => (
        <button
          key={`${indice}-${foto.src}`}
          type="button"
          aria-label={`Foto ${indice + 1} de ${total}`}
          aria-current={indice === actual ? "true" : undefined}
          onClick={() => {
            embla?.plugins().autoplay?.stop()
            irA(indice)
          }}
          className={cn("h-1.5 rounded-full bg-white transition-all duration-300", indice === actual ? "w-4" : "w-1.5 opacity-55 hover:opacity-90")}
        />
      ))}
    </div>
  )

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label={etiqueta}
      tabIndex={total > 1 ? 0 : undefined}
      onKeyDown={total > 1 ? alTeclear : undefined}
      className={cn("relative overflow-hidden bg-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white", className)}
    >
      <div ref={visor} className="size-full overflow-hidden">
        <ul className="flex size-full">
          {fotos.map((foto, indice) => (
            <li
              key={`${indice}-${foto.src}`}
              aria-roledescription="diapositiva"
              aria-label={`${indice + 1} de ${total}`}
              className="size-full min-w-0 flex-[0_0_100%]"
            >
              <Foto
                src={foto.src}
                alt={foto.alt}
                sizes={sizes}
                prioridad={prioridad && indice === 0}
                className="size-full object-cover"
                style={{ objectPosition: foto.position ?? "center" }}
              />
            </li>
          ))}
        </ul>
      </div>

      {total > 1 ? (
        <>
          {abajo ? (
            <div className="absolute right-5 bottom-5 z-10 flex items-center gap-2 md:right-8 md:bottom-6">
              {anterior}
              {puntos}
              {siguiente}
            </div>
          ) : (
            <>
              {anterior}
              {siguiente}
              {puntos}
            </>
          )}
        </>
      ) : null}
    </div>
  )
}
