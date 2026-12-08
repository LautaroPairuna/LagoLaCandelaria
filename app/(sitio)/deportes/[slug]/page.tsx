import { CalendarDays } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { FichaLateral, HeroFicha } from "@/components/category-detail"
import { MigasJsonLd } from "@/components/migas-json-ld"
import { anclaDe } from "@/lib/ancla"
import { whatsappDe } from "@/lib/contenido/derivados"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { cantidadDePropuestas, deportes, etiquetaDeModalidad, getDeporte } from "@/lib/deportes"
import { seoDeDeportes, seoDePagina } from "@/lib/seo"

export function generateStaticParams() {
  return deportes.map((deporte) => ({ slug: deporte.slug }))
}

export const dynamicParams = false

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const deporte = getDeporte(slug)
  if (!deporte) return { title: "Deportes en la naturaleza" }
  return seoDePagina({
    ...(seoDeDeportes[slug] ?? { titulo: deporte.nombre, descripcion: deporte.lead }),
    ruta: `/deportes/${slug}`,
  })
}

const botonWhatsapp =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-panel-verde px-5 py-2 text-center font-extrabold text-balance text-white transition hover:bg-[#23402b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"

export default async function DeportePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const deporte = getDeporte(slug)
  if (!deporte) notFound()
  const { contacto } = await contenidoDelSitio()

  return (
    <main className="bg-foam text-ink">
      <MigasJsonLd
        migas={[
          { nombre: "Inicio", ruta: "/" },
          { nombre: "Deportes en la naturaleza", ruta: "/deportes" },
          { nombre: deporte.nombre, ruta: `/deportes/${deporte.slug}` },
        ]}
      />
      <HeroFicha fotos={deporte.fotos} etiqueta={`Fotos de ${deporte.nombre}`}>
        <FichaLateral
          volverHref="/deportes"
          volverEtiqueta="Volver a Deportes en la naturaleza"
          kicker="Deportes en la naturaleza"
          titulo={deporte.nombre}
          resumen={deporte.lead}
          datos={[{ icono: CalendarDays, etiqueta: "Días", valor: deporte.chip }]}
          reservaHref={deporte.reserva}
          verHref="#modalidades"
          verEtiqueta="Ver propuestas"
        />
      </HeroFicha>

      <section aria-labelledby="modalidades" className="mx-auto max-w-[1600px] px-5 pt-10 pb-20 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="modalidades" className="font-display text-3xl tracking-tight">
            Clases y práctica
          </h2>
          <span className="rounded-full bg-cream px-3 py-1 text-sm font-semibold text-ink/70 ring-1 ring-ink/10">{cantidadDePropuestas(deporte)}</span>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {deporte.modalidades.map((modalidad, indice) => (
            <li key={modalidad.titulo} id={anclaDe(modalidad.titulo)} className="scroll-mt-24 flex flex-col rounded-[1.2rem] bg-white p-5 shadow-[0_10px_28px_rgba(58,53,48,0.08)] ring-1 ring-black/5">
              <span className="text-sm font-semibold text-lake-ink">0{indice + 1}</span>
              <h3 className="font-display mt-2 text-2xl leading-tight tracking-tight">{modalidad.titulo}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink/75">{modalidad.texto}</p>
              <a
                href={whatsappDe(contacto, "CAMPAMENTO", `Hola! Quiero consultar por ${deporte.nombre}: ${modalidad.titulo}.`)}
                target="_blank"
                rel="noreferrer"
                className={`${botonWhatsapp} mt-5`}
              >
                {etiquetaDeModalidad(indice)}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
