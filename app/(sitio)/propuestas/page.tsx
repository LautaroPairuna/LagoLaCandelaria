import { Suspense } from "react"

import { PageHero } from "@/components/page-hero"
import { RecuadroReservas, RecuadroReservasDelEnlace } from "@/components/reserva-nueva/recuadro-reservas"
import { BotonReservar } from "@/components/site-header"
import { HorariosDeActividades } from "@/components/visita/horarios-de-actividades"
import { whatsappDe } from "@/lib/contenido/derivados"
import { contenidoDelSitio, programacionDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"

export const metadata = seoDePagina({ ...seoDePaginas.propuestas, ruta: "/propuestas" })

const botonWhatsapp =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#25D366] px-5 py-2 text-center font-extrabold text-balance text-[#05351c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"

// La propuesta que llega por el enlace (?propuesta=...&opcion=...) la lee el recuadro en el
// navegador, así la página sigue siendo estática.
export default async function PropuestasPage() {
  const [{ paginasDelMenu, contacto, reglamentos }, programacion] = await Promise.all([contenidoDelSitio(), programacionDelSitio()])
  const encabezado = paginasDelMenu.propuestas
  return (
    <main className="bg-foam text-ink">
      <PageHero kicker={encabezado.kicker} title={encabezado.titulo}>
        {encabezado.texto}
      </PageHero>

      <div className="mx-auto max-w-[1280px] px-5 pb-20 md:px-8">
        <aside className="flex flex-col gap-4 rounded-[1.4rem] bg-ink px-6 py-5 text-cream lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-extrabold">¿No sabés cuál elegir?</h2>
            <p className="mt-1 text-cream/85">Escribinos y te ayudamos a armar tu día, tu salida con el colegio o tu escapada en bungalow.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:shrink-0">
            <BotonReservar className="h-12 px-6" />
            <a href={whatsappDe(contacto)} target="_blank" rel="noreferrer" className={botonWhatsapp}>
              WhatsApp Finde
            </a>
            <a href={whatsappDe(contacto, "CAMPAMENTO")} target="_blank" rel="noreferrer" className={botonWhatsapp}>
              WhatsApp Colegios y Deportes
            </a>
          </div>
        </aside>

        <Suspense fallback={<RecuadroReservas />}>
          <RecuadroReservasDelEnlace />
        </Suspense>

        <section aria-labelledby="horarios" className="mt-14 max-w-3xl">
          <h2 id="horarios" className="font-display text-3xl tracking-tight">
            Horarios de las actividades
          </h2>
          <p className="mt-1 mb-4 text-ink/70">Finde en familia y Bungalows. Todas están incluidas en la entrada.</p>
          <HorariosDeActividades programacion={programacion} horarioDelPredio={reglamentos.horarioDelPredio} />
        </section>
      </div>
    </main>
  )
}
