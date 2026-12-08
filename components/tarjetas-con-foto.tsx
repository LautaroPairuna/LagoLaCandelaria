import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { FotosQueCambian } from "@/components/fotos-que-cambian"
import type { Photo } from "@/lib/categories"

/// `accion` reemplaza a la flecha por un botón propio (por ejemplo "Reservar"): la tarjeta
/// sigue abriendo la ficha, y el botón queda por encima para hacer otra cosa.
/// `descripcion` es el texto corto de la variante "ficha" (si falta, usa `detalle`).
export type TarjetaConFoto = { href: string; titulo: string; detalle: string; fotos: Photo[]; accion?: React.ReactNode; descripcion?: string }

/// "foto": foto completa y alta (Propuestas). "apaisada": foto completa, más ancha que alta.
/// "ficha": tarjeta blanca con la foto arriba y el nombre con una línea corta debajo.
export type VarianteTarjetas = "foto" | "apaisada" | "ficha"

const tarjeta =
  "tarjeta-foto group relative flex flex-col justify-end overflow-hidden rounded-[1.4rem] bg-ink text-cream shadow-[0_16px_40px_rgba(58,53,48,0.16)] ring-1 ring-black/5"
const foco = "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-orange"

/// `alto` pisa la proporción de las tarjetas (una clase de alto), para que quepan en la
/// primera pantalla junto a otras cosas.
export function TarjetasConFoto({ tarjetas, alto, variante = "foto" }: { tarjetas: TarjetaConFoto[]; alto?: string; variante?: VarianteTarjetas }) {
  const cinco = tarjetas.length === 5
  const proporcion = alto ?? (variante === "apaisada" ? "aspect-[4/3]" : `aspect-[3/4] ${cinco ? "xl:aspect-[5/8]" : ""}`)
  return (
    <ul data-revelar="grupo" className={`grid gap-5 sm:grid-cols-2 ${cinco ? "lg:grid-cols-3 xl:grid-cols-5 xl:gap-4" : "lg:grid-cols-4"}`}>
      {tarjetas.map((item, indice) => {
        if (variante === "ficha") {
          return (
            <li key={item.href}>
              <Link href={item.href} className={`tarjeta-foto group flex h-full flex-col overflow-hidden rounded-[1.2rem] bg-white shadow-[0_10px_30px_rgba(58,53,48,0.08)] ring-1 ring-black/5 ${foco}`}>
                <span className="relative block aspect-[4/3] overflow-hidden bg-ink">
                  <span className="tarjeta-foto__imagen absolute inset-0">
                    <FotosQueCambian puntos fotos={item.fotos} retrasoMs={indice * 1000} sizes="(min-width: 1280px) 20vw, (min-width: 640px) 33vw, 50vw" />
                  </span>
                </span>
                <span className={`flex flex-col gap-1.5 p-5 ${cinco ? "xl:p-4" : ""}`}>
                  <span className={`font-display block text-[1.35rem] leading-[1.1] tracking-tight text-ink [overflow-wrap:anywhere] ${cinco ? "xl:text-[1.15rem]" : ""}`}>{item.titulo}</span>
                  <span className="line-clamp-2 block text-sm leading-relaxed text-ink/65">{item.descripcion ?? item.detalle}</span>
                </span>
              </Link>
            </li>
          )
        }
        const contenido = (
          <>
            <span className="tarjeta-foto__imagen absolute inset-0">
              <FotosQueCambian puntos fotos={item.fotos} retrasoMs={indice * 1000} sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" />
            </span>
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <span aria-hidden className="tarjeta-foto__velo absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0" />
            <span className={`relative flex gap-3 p-5 ${item.accion ? "flex-col items-start" : "items-end justify-between"} ${cinco ? "xl:gap-2 xl:p-4" : ""}`}>
              <span className="min-w-0 max-w-full">
                <span className="inline-block max-w-full truncate rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide ring-1 ring-white/30 backdrop-blur-sm">{item.detalle}</span>
                <span className={`font-display mt-2.5 block text-[1.65rem] leading-[1.05] tracking-tight [overflow-wrap:anywhere] ${cinco ? "xl:text-[1.3rem]" : ""}`}>{item.titulo}</span>
              </span>
              {item.accion ? (
                <span className="relative z-20 shrink-0">{item.accion}</span>
              ) : (
                <span aria-hidden className={`tarjeta-foto__flecha grid size-11 shrink-0 place-items-center rounded-full bg-cream text-ink ${cinco ? "xl:size-9" : ""}`}>
                  <ArrowRight className="size-5" />
                </span>
              )}
            </span>
          </>
        )
        return (
          <li key={item.href}>
            {item.accion ? (
              <div className={`${tarjeta} ${proporcion}`}>
                <Link href={item.href} aria-label={item.titulo} className={`absolute inset-0 z-10 rounded-[1.4rem] ${foco}`} />
                {contenido}
              </div>
            ) : (
              <Link href={item.href} className={`${tarjeta} ${proporcion} ${foco}`}>
                {contenido}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
