import { getStay, type Photo } from "@/lib/categories"
import { deportes } from "@/lib/deportes"
import { esFotoDeMuestra } from "@/lib/fotos"

export type CaminoDeReserva = "familia" | "bungalows" | "estudiantil" | "aventura"

/// La ficha que se abre al tocar la foto o el nombre de cada tarjeta.
export const fichaDeLaPropuesta: Record<CaminoDeReserva, string> = {
  familia: "/estadia/pasar-el-dia",
  estudiantil: "/estadia/campamento",
  aventura: "/deportes",
  bungalows: "/estadia/bungalows",
}

const MAXIMO_DE_FOTOS = 4

function fotosDeLaFicha(href: string): Photo[] {
  const ficha = getStay(href.replace("/estadia/", ""))
  return ficha ? [ficha.banner, ...ficha.subactivities.flatMap((item) => item.photos.slice(0, 1))] : []
}

/// Las fotos que rotan en la tarjeta: la elegida en el panel primero, y después las de su ficha.
export function fotosDeLaPropuesta(id: CaminoDeReserva, principal: Photo): Photo[] {
  const otras = id === "aventura" ? deportes.map((deporte) => deporte.fotos[0]) : fotosDeLaFicha(fichaDeLaPropuesta[id])
  const vistas = new Set([principal.src])
  const fotos = [principal]
  for (const foto of otras) {
    if (!foto || vistas.has(foto.src) || esFotoDeMuestra(foto.src)) continue
    vistas.add(foto.src)
    fotos.push(foto)
  }
  return fotos.slice(0, MAXIMO_DE_FOTOS)
}
