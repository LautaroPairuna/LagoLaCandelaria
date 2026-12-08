import type { MetadataRoute } from "next"

import { categories, stays } from "@/lib/categories"
import { deportes } from "@/lib/deportes"
import { reglamentos } from "@/lib/reglamentos"
import { urlSitio } from "@/lib/url-sitio"

export default function sitemap(): MetadataRoute.Sitemap {
  const rutas = [
    "/",
    "/propuestas",
    "/actividades",
    "/instalaciones",
    "/nosotros",
    "/el-lugar",
    "/contacto",
    "/estadia",
    "/restaurante",
    "/cotizar",
    "/deportes",
    ...deportes.map((deporte) => `/deportes/${deporte.slug}`),
    ...categories.map((category) => `/categorias/${category.slug}`),
    ...stays.map((stay) => `/estadia/${stay.slug}`),
    ...Object.keys(reglamentos).map((tipo) => `/reglamento/${tipo}`),
  ]
  return rutas.map((ruta) => ({ url: `${urlSitio}${ruta}` }))
}
