import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { MigasJsonLd } from "@/components/migas-json-ld"
import { TarjetasConFoto } from "@/components/tarjetas-con-foto"
import { whatsappDe } from "@/lib/contenido/derivados"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { cantidadDePropuestas, deportes } from "@/lib/deportes"
import { seoDePagina, seoDePaginas } from "@/lib/seo"

export const metadata = seoDePagina({ ...seoDePaginas.deportes, ruta: "/deportes" })

const botonWhatsapp =
  "inline-flex min-h-12 items-center justify-center rounded-full bg-[#25D366] px-5 py-2 text-center font-extrabold text-balance text-[#05351c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"

export default async function DeportesPage() {
  const { contacto } = await contenidoDelSitio()
  const tarjetas = deportes.map((deporte) => ({
    href: `/deportes/${deporte.slug}`,
    titulo: deporte.nombre,
    detalle: cantidadDePropuestas(deporte),
    fotos: deporte.fotos,
  }))
  return (
    <main className="bg-foam text-ink">
      <MigasJsonLd
        migas={[
          { nombre: "Inicio", ruta: "/" },
          { nombre: "Propuestas", ruta: "/propuestas" },
          { nombre: "Deportes en la naturaleza", ruta: "/deportes" },
        ]}
      />
      <section className="bg-cream">
        <div className="rise mx-auto max-w-[1600px] px-5 pt-28 pb-8 md:px-8 md:pt-32 md:pb-10">
          <Link href="/propuestas" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden />
            Volver a Propuestas
          </Link>
          <h1 className="font-display mt-4 max-w-3xl text-[clamp(2.2rem,4vw,3.4rem)] leading-[1] tracking-[-0.02em]">Deportes en la naturaleza</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-text-muted">
            Sábados, domingos y feriados. Elegí tu deporte y reservá, o contanos qué querés hacer y te armamos tu actividad a medida.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] px-5 pt-8 pb-20 md:px-8">
        <TarjetasConFoto tarjetas={tarjetas} variante="apaisada" />

        <aside className="mt-10 flex flex-col gap-4 rounded-[1.4rem] bg-ink px-6 py-5 text-cream lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-extrabold">¿Buscás otra cosa?</h2>
            <p className="mt-1 text-cream/85">Contanos qué querés y te armamos tu actividad a medida.</p>
          </div>
          <a href={whatsappDe(contacto, "CAMPAMENTO")} target="_blank" rel="noreferrer" className={`${botonWhatsapp} lg:shrink-0`}>
            WhatsApp Deportes
          </a>
        </aside>
      </div>
    </main>
  )
}
