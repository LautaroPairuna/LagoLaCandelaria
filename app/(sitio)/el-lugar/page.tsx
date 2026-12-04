import { GaleriaDelLugar } from "@/components/galeria-del-lugar"
import { PageHero } from "@/components/page-hero"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"

export const metadata = seoDePagina({ ...seoDePaginas["el-lugar"], ruta: "/el-lugar" })

export default async function ElLugarPage() {
  const { paginasDelMenu } = await contenidoDelSitio()
  const encabezado = paginasDelMenu.elLugar
  return (
    <main className="bg-foam text-ink">
      <PageHero kicker={encabezado.kicker} title={encabezado.titulo}>
        {encabezado.texto}
      </PageHero>
      <div className="mx-auto max-w-[1280px] px-5 pb-20 md:px-8">
        <GaleriaDelLugar fotos={paginasDelMenu.galeria} />
      </div>
    </main>
  )
}
