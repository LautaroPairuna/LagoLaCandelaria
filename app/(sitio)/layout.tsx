import { ProveedorDeContenido } from "@/components/contenido-del-sitio"
import { DatosEstructurados } from "@/components/datos-estructurados"
import { RevelarAlBajar } from "@/components/revelar-al-bajar"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { contenidoDelSitio, seccionesEstudiantilesDelSitio } from "@/lib/contenido/leer"
import { leerPreciosDelSitio } from "@/lib/precios"

export default async function SitioLayout({ children }: LayoutProps<"/">) {
  const [contenido, estudiantiles, precios] = await Promise.all([contenidoDelSitio(), seccionesEstudiantilesDelSitio(), leerPreciosDelSitio()])
  return (
    <ProveedorDeContenido contenido={{ contacto: contenido.contacto, propuestas: contenido.propuestas, estudiantiles, precios }}>
      <DatosEstructurados contacto={contenido.contacto} />
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <RevelarAlBajar />
      <SiteFooter inicio={contenido.inicio} contacto={contenido.contacto} />
    </ProveedorDeContenido>
  )
}
