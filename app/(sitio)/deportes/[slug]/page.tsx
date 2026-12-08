import { ArrowLeft, CalendarDays } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { FotosQueCambian } from "@/components/fotos-que-cambian"
import { MigasJsonLd } from "@/components/migas-json-ld"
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
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#25D366] px-5 py-2 text-center font-extrabold text-balance text-[#05351c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"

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
      <section className="bg-cream">
        <div className="rise mx-auto grid max-w-[1600px] gap-8 px-5 pt-28 pb-10 md:grid-cols-2 md:items-center md:gap-12 md:px-8 md:pt-32 md:pb-12">
          <div>
            <Link href="/deportes" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden />
              Volver a Deportes en la naturaleza
            </Link>
            <h1 className="font-display mt-4 text-[clamp(2.2rem,4vw,3.4rem)] leading-[1] tracking-[-0.02em]">{deporte.nombre}</h1>
            <p className="mt-3 inline-block rounded-full bg-lake-soft px-3 py-1.5 text-sm font-semibold text-lake-ink">{deporte.chip}</p>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-text-muted">{deporte.lead}</p>
            <Link
              href={deporte.reserva}
              className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange px-6 font-extrabold whitespace-nowrap text-sobre-naranja shadow-[0_8px_22px_rgba(20,25,20,0.22)] transition hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              <CalendarDays className="size-[1.15em]" aria-hidden />
              Reservar
            </Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[1.4rem] bg-ink shadow-[0_16px_40px_rgba(58,53,48,0.16)] ring-1 ring-black/5">
            <FotosQueCambian fotos={deporte.fotos} sizes="(min-width: 768px) 600px, 100vw" />
          </div>
        </div>
      </section>

      <section aria-labelledby="modalidades" className="mx-auto max-w-[1600px] px-5 pt-10 pb-20 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="modalidades" className="font-display text-3xl tracking-tight">
            Clases y práctica
          </h2>
          <span className="rounded-full bg-cream px-3 py-1 text-sm font-semibold text-ink/70 ring-1 ring-ink/10">{cantidadDePropuestas(deporte)}</span>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {deporte.modalidades.map((modalidad, indice) => (
            <li key={modalidad.titulo} className="flex flex-col rounded-[1.15rem] bg-cream p-5 ring-1 ring-ink/10">
              <h3 className="font-display text-2xl leading-tight tracking-tight">{modalidad.titulo}</h3>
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
