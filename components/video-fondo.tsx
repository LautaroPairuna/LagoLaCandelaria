"use client"

import { useEffect, useRef } from "react"

import { debeCargarElVideo, type ConexionDelNavegador } from "./video-fondo-conexion"

export function VideoFondo({
  src,
  poster,
  className,
  diferido = false,
}: {
  src: string
  poster?: string
  className?: string
  diferido?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const conexion = (navigator as Navigator & { connection?: ConexionDelNavegador }).connection
    if (!debeCargarElVideo({ reducirMovimiento: window.matchMedia("(prefers-reduced-motion: reduce)").matches, conexion })) return

    const reproducir = () => {
      if (!video.getAttribute("src")) video.src = src
      video.play().catch(() => undefined)
    }
    if (!diferido) {
      // No compite con la carga inicial: arranca recién cuando la página terminó de cargar.
      if (document.readyState === "complete") {
        reproducir()
        return
      }
      window.addEventListener("load", reproducir, { once: true })
      return () => window.removeEventListener("load", reproducir)
    }

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) reproducir()
        else video.pause()
      },
      { rootMargin: "200px 0px" },
    )
    observador.observe(video)
    return () => observador.disconnect()
  }, [src, diferido])

  return (
    <video
      ref={ref}
      className={className}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
    />
  )
}
