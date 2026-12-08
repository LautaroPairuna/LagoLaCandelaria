import { ChevronRight, CircleHelp, Clock, MessageCircle, X } from "lucide-react"
import { Suspense } from "react"

import { PageHero } from "@/components/page-hero"
import { RecuadroReservas, RecuadroReservasDelEnlace } from "@/components/reserva-nueva/recuadro-reservas"
import { HorariosDeActividades } from "@/components/visita/horarios-de-actividades"
import { whatsappDe } from "@/lib/contenido/derivados"
import { contenidoDelSitio, programacionDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"

export const metadata = seoDePagina({ ...seoDePaginas.propuestas, ruta: "/propuestas" })

// La propuesta que llega por el enlace (?propuesta=...&opcion=...) la lee el recuadro en el
// navegador, así la página sigue siendo estática.
export default async function PropuestasPage() {
  const [{ paginasDelMenu, contacto, reglamentos }, programacion] = await Promise.all([contenidoDelSitio(), programacionDelSitio()])
  const encabezado = paginasDelMenu.propuestas
  return (
    <main className="bg-foam text-ink">
      <PageHero
        kicker={encabezado.kicker}
        title={encabezado.titulo}
        aside={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              popoverTarget="horarios-propuestas"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-panel-verde/30 bg-white px-4 text-sm font-semibold text-panel-verde transition hover:border-panel-verde focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              <Clock className="size-4" aria-hidden />
              Horarios de las actividades
            </button>
            <div
              id="horarios-propuestas"
              popover="auto"
              aria-labelledby="horarios-titulo"
              className="m-auto max-h-[min(40rem,calc(100svh-3rem))] w-[min(36rem,calc(100vw-2.5rem))] overflow-hidden rounded-[1.4rem] bg-white p-0 text-ink shadow-[0_30px_80px_rgba(35,64,43,0.28)] backdrop:bg-[#23402b]/40 backdrop:backdrop-blur-[2px] [&:popover-open]:flex [&:popover-open]:flex-col"
            >
              <div className="relative shrink-0 border-b border-ink/10 px-6 pt-6 pb-4">
                <button
                  type="button"
                  popoverTarget="horarios-propuestas"
                  popoverTargetAction="hide"
                  aria-label="Cerrar"
                  className="absolute top-4 right-4 grid size-9 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-orange"
                >
                  <X className="size-5" aria-hidden />
                </button>
                <span className="grid size-11 place-items-center rounded-full bg-panel-verde/10 text-panel-verde">
                  <Clock className="size-5" aria-hidden />
                </span>
                <h2 id="horarios-titulo" className="font-display mt-4 text-2xl tracking-tight">
                  Horarios de las actividades
                </h2>
                <p className="mt-1 text-sm text-ink/65">Finde en familia y Bungalows: todas están incluidas en la entrada.</p>
              </div>
              <div className="min-h-0 overflow-y-auto px-6 py-5">
                <HorariosDeActividades programacion={programacion} horarioDelPredio={reglamentos.horarioDelPredio} />
              </div>
            </div>
            <button
              type="button"
              popoverTarget="ayuda-propuestas"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-panel-verde px-4 text-sm font-semibold text-white transition hover:bg-[#23402b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              <CircleHelp className="size-4" aria-hidden />
              ¿No sabés cuál elegir?
            </button>
            <div
              id="ayuda-propuestas"
              popover="auto"
              aria-labelledby="ayuda-titulo"
              className="m-auto w-[min(28rem,calc(100vw-2.5rem))] overflow-hidden rounded-[1.4rem] bg-white p-0 text-ink shadow-[0_30px_80px_rgba(35,64,43,0.28)] backdrop:bg-[#23402b]/40 backdrop:backdrop-blur-[2px]"
            >
              <div className="relative px-6 pt-6 pb-5">
                <button
                  type="button"
                  popoverTarget="ayuda-propuestas"
                  popoverTargetAction="hide"
                  aria-label="Cerrar"
                  className="absolute top-4 right-4 grid size-9 place-items-center rounded-full text-ink/50 transition hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-orange"
                >
                  <X className="size-5" aria-hidden />
                </button>
                <span className="grid size-11 place-items-center rounded-full bg-panel-verde/10 text-panel-verde">
                  <CircleHelp className="size-5" aria-hidden />
                </span>
                <h2 id="ayuda-titulo" className="font-display mt-4 text-2xl tracking-tight">
                  ¿No sabés cuál elegir?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink/65">Escribinos y te ayudamos a armar tu día, tu salida con el colegio o tu escapada en bungalow.</p>
              </div>
              <ul className="border-t border-ink/10">
                {[
                  { href: whatsappDe(contacto), titulo: "Finde en familia y bungalows", numero: contacto.whatsapp },
                  { href: whatsappDe(contacto, "CAMPAMENTO"), titulo: "Colegios, campamentos y deportes", numero: contacto.whatsappGrupos },
                ].map((canal) => (
                  <li key={canal.titulo} className="border-b border-ink/10 last:border-b-0">
                    <a
                      href={canal.href}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center gap-4 px-6 py-4 transition hover:bg-panel-verde/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-panel-verde text-white">
                        <MessageCircle className="size-[1.1rem]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{canal.titulo}</span>
                        <span className="block text-sm text-ink/60 tabular-nums">WhatsApp {canal.numero}</span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-panel-verde" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
      >
        {encabezado.texto}
      </PageHero>

      <div className="mx-auto max-w-[1600px] px-5 pb-12 md:px-8">
        <Suspense fallback={<RecuadroReservas />}>
          <RecuadroReservasDelEnlace />
        </Suspense>

      </div>
    </main>
  )
}
