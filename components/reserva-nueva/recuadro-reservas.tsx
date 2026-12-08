"use client"

import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { cartaDelRestaurante, type CartaPublica } from "@/app/(sitio)/reserva/carta"
import { useContenido } from "@/components/contenido-del-sitio"
import { Foto } from "@/components/foto"
import { fichaDeLaPropuesta, fotosDeLaPropuesta } from "@/components/reserva-nueva/fichas-de-propuestas"
import { FlujoVisita } from "@/components/reserva-nueva/flujo-visita"
import { FormularioGrupo } from "@/components/reserva-nueva/formulario-grupo"
import { ListaEstudiantil } from "@/components/reserva-nueva/lista-estudiantil"
import { Profes } from "@/components/reserva-nueva/profes"
import { TarjetasConFoto } from "@/components/tarjetas-con-foto"
import { subirAlRecuadro } from "@/lib/avisos"
import { deportes } from "@/lib/deportes"
import { cn } from "cn"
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
    <div className={cn("mt-3 min-w-0 max-w-full text-ink", camino === null ? "" : "reserva-en-agua rounded-[1.8rem] bg-foam p-4 shadow-[0_24px_70px_rgba(4,22,28,0.38)] sm:p-6 md:p-8")}>
      <div id="recuadro-reservas" className="min-w-0 max-w-full">
        {camino ? (
          <button type="button" onClick={volver} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden />
            {volverTexto}
          </button>
        ) : (
          <h3 className="sr-only">Elegí y empezá la reserva</h3>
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

const datoCorto: Record<Exclude<Camino, "estudiantil" | "aventura">, string> = {
  familia: "Todas las actividades incluidas",
  bungalows: "4 bungalows para 4 personas",
}

function Caminos({ onElegir }: { onElegir: (id: Camino) => void }) {
  const { propuestas, estudiantiles } = useContenido()
  const cantidadEstudiantil = estudiantiles.reduce((total, seccion) => total + seccion.propuestas.length, 0)
  const chips: Record<Camino, string> = {
    ...datoCorto,
    estudiantil: `${cantidadEstudiantil} propuestas`,
    aventura: `${deportes.length} deportes`,
  }
  const tarjetas = propuestas.caminos.map((item, indice) => {
    const id = caminos[indice]
    return {
      href: fichaDeLaPropuesta[id],
      titulo: item.titulo,
      detalle: chips[id],
      fotos: fotosDeLaPropuesta(id, item.foto),
      accion: (
        <button
          type="button"
          onClick={() => onElegir(id)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-orange px-4 text-sm font-extrabold text-sobre-naranja transition hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
        >
          <CalendarDays className="size-4" aria-hidden />
          Reservar
        </button>
      ),
    }
  })
  return <TarjetasConFoto tarjetas={tarjetas} alto="aspect-[3/4] alto-propuestas" />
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
