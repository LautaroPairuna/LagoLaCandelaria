"use client"

import { X } from "lucide-react"
import { useRef, useState } from "react"

import { Foto } from "@/components/foto"
import type { FotoConTexto } from "@/lib/contenido/campos"
import { cn } from "cn"

export type FotoDelLugar = { nombre: string; foto: FotoConTexto }

export function GaleriaDelLugar({ fotos }: { fotos: FotoDelLugar[] }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [abierta, setAbierta] = useState<FotoDelLugar | null>(null)

  function abrir(foto: FotoDelLugar) {
    setAbierta(foto)
    // Se abre después de que React pinta la foto, así el foco cae en el botón de cerrar.
    window.requestAnimationFrame(() => dialogo.current?.showModal())
  }

  return (
    <>
      <ul data-revelar="grupo" className="grid auto-rows-[11rem] grid-cols-2 gap-3 md:auto-rows-[13rem] md:grid-cols-4">
        {fotos.map((item, indice) => (
          <li key={`${indice}-${item.foto.src}`} className={cn(indice === 0 && "col-span-2 row-span-2", indice === 1 && "col-span-2")}>
            <button
              type="button"
              onClick={() => abrir(item)}
              className="group relative block size-full overflow-hidden rounded-[1.1rem] bg-ink focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-orange"
            >
              <Foto
                src={item.foto.src}
                alt={item.foto.alt}
                sizes={indice === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                className="size-full object-cover transition duration-700 group-hover:scale-[1.04] motion-reduce:transition-none"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pt-8 pb-2.5 text-left text-sm font-bold text-cream">
                {item.nombre}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogo}
        aria-label={abierta?.nombre ?? "Foto"}
        onClose={() => setAbierta(null)}
        onClick={() => dialogo.current?.close()}
        className="m-auto max-h-[92svh] max-w-[min(92vw,1400px)] bg-transparent p-0 backdrop:bg-black/85"
      >
        {abierta ? (
          <figure className="relative">
            <Foto src={abierta.foto.src} alt={abierta.foto.alt} sizes="92vw" className="max-h-[86svh] w-auto rounded-[1rem] object-contain" />
            <figcaption className="mt-2 text-center font-bold text-cream">{abierta.nombre}</figcaption>
            <button
              type="button"
              autoFocus
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-black/60 text-cream focus-visible:outline-2 focus-visible:outline-orange"
            >
              <X className="size-6" aria-hidden />
              <span className="sr-only">Cerrar</span>
            </button>
          </figure>
        ) : null}
      </dialog>
    </>
  )
}
