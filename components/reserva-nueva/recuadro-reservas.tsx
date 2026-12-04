"use client"

import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { cartaDelRestaurante, type CartaPublica } from "@/app/(sitio)/reserva/carta"
import { useContenido } from "@/components/contenido-del-sitio"
import { Foto } from "@/components/foto"
import { FlujoVisita } from "@/components/reserva-nueva/flujo-visita"
import { FormularioGrupo } from "@/components/reserva-nueva/formulario-grupo"
import { ListaEstudiantil } from "@/components/reserva-nueva/lista-estudiantil"
import { Profes } from "@/components/reserva-nueva/profes"
import { subirAlRecuadro } from "@/lib/avisos"
import { buscarPropuestaEstudiantil, propuestas } from "@/lib/propuestas"

type Camino = "familia" | "bungalows" | "estudiantil" | "aventura"

// En el mismo orden que las tarjetas que se editan en el panel (Sitio web → Propuestas).
const caminos: Camino[] = ["familia", "estudiantil", "aventura", "bungalows"]
const opcionesDeAventura = ["nado", "profes"] as const

/// El recuadro con la propuesta del enlace (/propuestas?propuesta=bungalows). Lee la URL
/// en el navegador para que la página siga siendo estática.
export function RecuadroReservasDelEnlace() {
  const params = useSearchParams()
  return <RecuadroReservas propuestaInicial={params.get("propuesta") ?? undefined} opcionInicial={params.get("opcion") ?? undefined} />
}

export function RecuadroReservas({ propuestaInicial, opcionInicial }: { propuestaInicial?: string; opcionInicial?: string }) {
  const caminoInicial = caminos.some((item) => item === propuestaInicial) ? (propuestaInicial as Camino) : null
  const aventuraInicial = propuestas
    .find((item) => item.id === "aventura")
    ?.opciones.find((item) => item.id === opcionInicial)?.flujo
  const [camino, setCamino] = useState<Camino | null>(caminoInicial)
  const [estudiantilId, setEstudiantilId] = useState<string | null>(
    caminoInicial === "estudiantil" && buscarPropuestaEstudiantil(opcionInicial) ? (opcionInicial ?? null) : null,
  )
  const [aventura, setAventura] = useState<"nado" | "profes" | null>(
    caminoInicial === "aventura" && (aventuraInicial === "nado" || aventuraInicial === "profes") ? aventuraInicial : null,
  )
  const [carta, setCarta] = useState<CartaPublica[]>([])
  const { estudiantiles } = useContenido()
  const cartaLista = useRef(false)

  useEffect(() => {
    if (camino !== "familia" || cartaLista.current) return
    cartaLista.current = true
    cartaDelRestaurante()
      .then(setCarta)
      .catch(() => {
        cartaLista.current = false
        setCarta([])
      })
  }, [camino])

  function elegir(id: Camino) {
    setCamino(id)
    setEstudiantilId(null)
    setAventura(null)
    subirAlRecuadro()
  }

  function elegirEstudiantil(id: string) {
    if (!buscarPropuestaEstudiantil(id)) return
    setEstudiantilId(id)
    subirAlRecuadro()
  }

  function elegirAventura(id: "nado" | "profes") {
    setAventura(id)
    subirAlRecuadro()
  }

  function volver() {
    if (estudiantilId) {
      setEstudiantilId(null)
      subirAlRecuadro()
      return
    }
    if (aventura) {
      setAventura(null)
      subirAlRecuadro()
      return
    }
    setCamino(null)
    subirAlRecuadro()
  }

  const estudiantil = estudiantilId ? estudiantiles.flatMap((seccion) => seccion.propuestas).find((item) => item.id === estudiantilId) : undefined
  const volverTexto = estudiantilId ? "Volver a las propuestas" : aventura ? "Volver a las actividades" : "Elegir otra visita"

  return (
    <div className="reserva-en-agua mt-8 min-w-0 max-w-full rounded-[1.8rem] bg-foam p-4 text-ink shadow-[0_24px_70px_rgba(4,22,28,0.38)] sm:p-6 md:p-8">
      <div id="recuadro-reservas" className="min-w-0 max-w-full">
        {camino ? (
          <button type="button" onClick={volver} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden />
            {volverTexto}
          </button>
        ) : (
          <h3 className="font-display mb-5 text-3xl tracking-tight">Elegí y empezá la reserva</h3>
        )}

        {camino === null ? <Caminos onElegir={elegir} /> : null}
        {camino === "familia" ? <FlujoVisita tipo="finde" carta={carta} /> : null}
        {camino === "bungalows" ? <FlujoVisita tipo="bungalow" /> : null}
        {camino === "estudiantil" && estudiantil ? <FormularioGrupo tipo="CAMPAMENTO" modalidad={estudiantil.titulo} propuestaId={estudiantil.id} noches={estudiantil.noches} /> : null}
        {camino === "estudiantil" && !estudiantil ? <ListaEstudiantil onReservar={elegirEstudiantil} /> : null}
        {camino === "aventura" && aventura === null ? <OpcionesAventura onElegir={elegirAventura} /> : null}
        {camino === "aventura" && aventura === "nado" ? <FlujoVisita tipo="nado" /> : null}
        {camino === "aventura" && aventura === "profes" ? <Profes /> : null}
      </div>
    </div>
  )
}

const datoCorto: Record<Exclude<Camino, "estudiantil">, string> = {
  familia: "Actividades incluidas",
  aventura: "Nado y deportes",
  bungalows: "4 bungalows para 4",
}

function Caminos({ onElegir }: { onElegir: (id: Camino) => void }) {
  const { propuestas, estudiantiles } = useContenido()
  const cantidadEstudiantil = estudiantiles.reduce((total, seccion) => total + seccion.propuestas.length, 0)
  return (
    <ul data-revelar="grupo" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {propuestas.caminos.map((item, indice) => {
        const id = caminos[indice]
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onElegir(id)}
              className="tarjeta-foto group relative flex aspect-[3/4] w-full flex-col justify-end overflow-hidden rounded-[1.4rem] bg-ink text-left text-cream shadow-[0_16px_40px_rgba(58,53,48,0.16)] ring-1 ring-black/5 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-orange"
            >
              <Foto
                src={item.foto.src}
                alt={item.foto.alt}
                sizes="(min-width: 1024px) 260px, (min-width: 640px) 50vw, 100vw"
                className="tarjeta-foto__imagen absolute inset-0 size-full object-cover"
              />
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <span aria-hidden className="tarjeta-foto__velo absolute inset-0 bg-gradient-to-t from-black/45 to-transparent opacity-0" />
              <span className="relative block p-5">
                <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide ring-1 ring-white/30 backdrop-blur-sm">
                  {id === "estudiantil" ? `${cantidadEstudiantil} propuestas` : datoCorto[id]}
                </span>
                <span className="font-display mt-2.5 block text-[1.65rem] leading-[1.05] tracking-tight">{item.titulo}</span>
                <span className="mt-4 flex w-fit items-center gap-2 rounded-full bg-orange px-5 py-2.5 font-extrabold text-sobre-naranja shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition group-hover:bg-orange-hover">
                  <CalendarDays className="size-[1.15em]" aria-hidden />
                  Reservar
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function OpcionesAventura({ onElegir }: { onElegir: (id: "nado" | "profes") => void }) {
  const { propuestas: contenido } = useContenido()
  return (
    <div>
      <h3 className="font-display mb-5 text-3xl tracking-tight">¿Qué actividad querés realizar?</h3>
      <ul className="grid gap-4 sm:grid-cols-2">
        {contenido.aventura.map((item, indice) => {
          const id = opcionesDeAventura[indice]
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onElegir(id)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-[1.4rem] border border-ink/10 bg-white text-left transition hover:-translate-y-0.5 hover:border-orange"
              >
                <span className="relative block aspect-[16/8] overflow-hidden">
                  <Foto src={item.foto.src} alt="" sizes="(min-width: 640px) 34vw, 100vw" className="size-full object-cover" />
                </span>
                <span className="block p-5">
                  <span className="font-display flex items-center justify-between gap-3 text-3xl tracking-tight">
                    {item.titulo}
                    <ArrowRight className="size-6 text-orange" aria-hidden />
                  </span>
                  <span className="mt-2 block leading-relaxed text-ink/70">{item.detalle}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
