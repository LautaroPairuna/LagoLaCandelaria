import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { FotosQueCambian } from "@/components/fotos-que-cambian"
import type { Photo } from "@/lib/categories"

export type TarjetaConFoto = { href: string; titulo: string; detalle: string; fotos: Photo[] }

export function TarjetasConFoto({ tarjetas }: { tarjetas: TarjetaConFoto[] }) {
  return (
    <ul data-revelar="grupo" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {tarjetas.map((tarjeta, indice) => (
        <li key={tarjeta.href}>
          <Link
            href={tarjeta.href}
            className="tarjeta-foto group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[1.4rem] bg-ink text-cream shadow-[0_16px_40px_rgba(58,53,48,0.16)] ring-1 ring-black/5 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-orange"
          >
            <span className="tarjeta-foto__imagen absolute inset-0">
              <FotosQueCambian fotos={tarjeta.fotos} retrasoMs={indice * 1000} sizes="(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw" />
            </span>
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <span aria-hidden className="tarjeta-foto__velo absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0" />
            <span className="relative flex items-end justify-between gap-3 p-5">
              <span className="min-w-0">
                <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide ring-1 ring-white/30 backdrop-blur-sm">{tarjeta.detalle}</span>
                <span className="font-display mt-2.5 block text-[1.65rem] leading-[1.05] tracking-tight">{tarjeta.titulo}</span>
              </span>
              <span aria-hidden className="tarjeta-foto__flecha grid size-11 shrink-0 place-items-center rounded-full bg-cream text-ink">
                <ArrowRight className="size-5" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
