"use client"

import { useEffect, useState } from "react"

import { Foto } from "@/components/foto"
import type { Photo } from "@/lib/categories"
import { cn } from "cn"

const INTERVALO_MS = 4000

/// Las fotos de una tarjeta, una cada 4 segundos con fundido y un zoom lento. Cada tarjeta
/// arranca con su propio retraso para que no cambien todas juntas.
export function FotosQueCambian({ fotos, sizes, retrasoMs = 0 }: { fotos: Photo[]; sizes: string; retrasoMs?: number }) {
  const [actual, setActual] = useState(0)

  // El temporizador es un reloj externo: el efecto solo se suscribe y se limpia.
  useEffect(() => {
    if (fotos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let intervalo = 0
    const inicio = window.setTimeout(() => {
      intervalo = window.setInterval(() => {
        if (!document.hidden) setActual((indice) => (indice + 1) % fotos.length)
      }, INTERVALO_MS)
    }, retrasoMs)
    return () => {
      window.clearTimeout(inicio)
      window.clearInterval(intervalo)
    }
  }, [fotos.length, retrasoMs])

  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden">
      {fotos.map((foto, indice) => (
        <span
          key={foto.src}
          className={cn("absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none", indice === actual ? "opacity-100" : "opacity-0")}
        >
          <Foto
            src={foto.src}
            alt=""
            sizes={sizes}
            className={cn(
              "size-full object-cover transition-transform ease-linear motion-reduce:transition-none",
              indice === actual ? "scale-110 duration-[5000ms]" : "scale-100 duration-0",
            )}
            style={{ objectPosition: foto.position ?? "center" }}
          />
        </span>
      ))}
    </span>
  )
}
