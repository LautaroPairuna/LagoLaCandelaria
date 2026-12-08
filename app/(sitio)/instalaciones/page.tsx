import { PageHero } from "@/components/page-hero"
import { TarjetasConFoto } from "@/components/tarjetas-con-foto"
import { fotosDeTarjeta } from "@/lib/contenido/fichas"
import { contenidoDelSitio, fichasDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"
import { fichasDeInstalaciones } from "@/lib/site"

export const metadata = seoDePagina({ ...seoDePaginas.instalaciones, ruta: "/instalaciones" })

export default async function InstalacionesPage() {
  const [{ paginasDelMenu }, { actividades, estadias }] = await Promise.all([contenidoDelSitio(), fichasDelSitio()])
  const encabezado = paginasDelMenu.instalaciones
  const tarjetas = fichasDeInstalaciones.flatMap(({ tipo, slug }) => {
    const ficha = (tipo === "categoria" ? actividades : estadias).find((item) => item.slug === slug)
    if (!ficha) return []
    return [{ href: tipo === "categoria" ? `/categorias/${slug}` : `/estadia/${slug}`, titulo: ficha.title, detalle: ficha.kicker, descripcion: ficha.summary, fotos: fotosDeTarjeta(ficha) }]
  })
  return (
    <main className="bg-foam text-ink">
      <PageHero kicker={encabezado.kicker} title={encabezado.titulo}>
        {encabezado.texto}
      </PageHero>
      <div className="mx-auto max-w-[1600px] px-5 pb-20 md:px-8">
        <TarjetasConFoto tarjetas={tarjetas} variante="ficha" />
      </div>
    </main>
  )
}
