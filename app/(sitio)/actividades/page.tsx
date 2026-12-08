import { PageHero } from "@/components/page-hero"
import { TarjetasConFoto } from "@/components/tarjetas-con-foto"
import { fotosDeTarjeta } from "@/lib/contenido/fichas"
import { contenidoDelSitio, fichasDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"
import { slugsDeActividades } from "@/lib/site"

export const metadata = seoDePagina({ ...seoDePaginas.actividades, ruta: "/actividades" })

export default async function ActividadesPage() {
  const [{ paginas }, { actividades }] = await Promise.all([contenidoDelSitio(), fichasDelSitio()])
  const encabezado = paginas.actividades
  const tarjetas = slugsDeActividades.flatMap((slug) => {
    const ficha = actividades.find((item) => item.slug === slug)
    if (!ficha) return []
    const cantidad = ficha.subactivities.length
    return [{ href: `/categorias/${slug}`, titulo: ficha.title, detalle: `${cantidad} ${cantidad === 1 ? "actividad" : "actividades"}`, fotos: fotosDeTarjeta(ficha) }]
  })
  return (
    <main className="bg-foam text-ink">
      <PageHero kicker={encabezado.kicker} title={encabezado.titulo}>
        {encabezado.texto}
      </PageHero>
      <div className="mx-auto max-w-[1600px] px-5 pb-20 md:px-8">
        <TarjetasConFoto tarjetas={tarjetas} variante="apaisada" />
      </div>
    </main>
  )
}
