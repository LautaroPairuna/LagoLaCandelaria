import type { Metadata } from "next"

import { fotoGenerada } from "@/lib/fotos"

export const NOMBRE_DEL_SITIO = "Lago La Candelaria"

type Texto = { titulo: string; descripcion: string }
type Imagen = { url: string; width: number; height: number; alt: string }

// Al definir la vista previa de una página, Next no hereda la imagen general: hay que
// indicarla siempre. Las fichas usan su propia portada; el resto, la imagen del sitio.
const imagenGeneral: Imagen = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Lago La Candelaria, predio recreativo en Tristán Suárez" }

const portadas: Record<string, string> = {
  "/restaurante": "/covers/restaurante.jpg",
  "/categorias/lago": "/covers/lago.jpg",
  "/categorias/parque-aereo": "/covers/parque-aereo.jpg",
  "/categorias/canchas": "/covers/canchas.jpg",
  "/categorias/playa": "/covers/playa.jpg",
  "/categorias/parrillas": "/covers/parrillas.jpg",
  "/categorias/bar": "/covers/restaurante.jpg",
  "/estadia/bungalows": "/covers/bungalows.jpg",
  "/estadia/pasar-el-dia": "/covers/lago.jpg",
  "/deportes": "/covers/lago.jpg",
  "/deportes/nado": "/covers/lago.jpg",
  "/deportes/trekking": "/covers/canchas.jpg",
  "/deportes/escalada": "/covers/parque-aereo.jpg",
  "/deportes/kayak": "/covers/lago.jpg",
}

export function imagenDePagina(ruta: string, alt: string): Imagen {
  const portada = portadas[ruta]
  if (!portada) return imagenGeneral
  const foto = fotoGenerada(portada)
  return { url: foto.respaldo, width: foto.ancho, height: foto.alto, alt }
}

export const rutasConPortada = Object.keys(portadas)

/// Metadatos de una página: título, descripción, canonical y vista previa al compartir
/// (Open Graph y Twitter). Next no copia el título a la vista previa, así que se arma acá.
export function seoDePagina({ titulo, descripcion, ruta }: Texto & { ruta: string }): Metadata {
  const completo = `${titulo} · ${NOMBRE_DEL_SITIO}`
  const imagen = imagenDePagina(ruta, titulo)
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta },
    openGraph: { type: "website", locale: "es_AR", siteName: NOMBRE_DEL_SITIO, title: completo, description: descripcion, url: ruta, images: [imagen] },
    twitter: { card: "summary_large_image", title: completo, description: descripcion, images: [imagen] },
  }
}

/// El inicio lleva el nombre completo como título, sin repetir el sufijo.
export function seoDeInicio(): Metadata {
  const { titulo, descripcion } = seoDelInicio
  return {
    title: { absolute: titulo },
    description: descripcion,
    alternates: { canonical: "/" },
    openGraph: { type: "website", locale: "es_AR", siteName: NOMBRE_DEL_SITIO, title: titulo, description: descripcion, url: "/", images: [imagenGeneral] },
    twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: [imagenGeneral] },
  }
}

export const seoDelInicio: Texto = {
  titulo: `${NOMBRE_DEL_SITIO} · Predio recreativo en Tristán Suárez`,
  descripcion:
    "Predio recreativo de 27 hectáreas en Tristán Suárez, Ezeiza, a 30 minutos de Capital. Lago, parque aéreo, parrillas, bungalows y campamentos. Con reserva.",
}

export const seoDePaginas = {
  propuestas: {
    titulo: "Propuestas y reservas",
    descripcion:
      "Finde en familia, propuestas estudiantiles, deportes en la naturaleza y bungalows en Tristán Suárez. Elegí la tuya y reservá: te queda un ticket con QR.",
  },
  instalaciones: {
    titulo: "Parrillas, playa, bungalows y restaurante",
    descripcion:
      "Parrillas y quinchos, gazebos y palapas, playa artificial, bungalows y restaurante en 27 hectáreas de Tristán Suárez, a 30 minutos de Capital Federal.",
  },
  nosotros: {
    titulo: "Nosotros: el equipo del Lago",
    descripcion:
      "Conocé al equipo de Lago La Candelaria, el espacio recreativo de Tristán Suárez para familias, colegios y grupos, y lo que opinan quienes nos visitaron.",
  },
  "el-lugar": {
    titulo: "El lugar: fotos del predio",
    descripcion:
      "Fotos del predio de Lago La Candelaria en Tristán Suárez: el lago, la playa, las aves, la arboleda y los atardeceres en 27 hectáreas de naturaleza.",
  },
  contacto: {
    titulo: "Contacto y cómo llegar",
    descripcion:
      "Escribinos por WhatsApp, llamanos o mandanos un mail. Estamos en Blas Parera 6100, Tristán Suárez, a 30 minutos de Capital Federal. Mirá el mapa.",
  },
  actividades: {
    titulo: "Actividades: kayak, tirolesa y canchas",
    descripcion:
      "Todas las actividades del predio en Tristán Suárez: lago, parque aéreo, canchas, playa, parrillas y palapas, bar y restaurante. La entrada es al predio.",
  },
  estadia: {
    titulo: "Bungalows, campamento y pasar el día",
    descripcion:
      "Quedate a dormir en bungalows o en campamento, o pasá el día en el predio de Tristán Suárez. Cada opción tiene su ficha y la fecha se confirma con el equipo.",
  },
  restaurante: {
    titulo: "Restaurante y bar de playa",
    descripcion:
      "Restaurante, bar de playa, parrilla y gazebo en el predio de Tristán Suárez, junto al lago. También se puede traer la comida.",
  },
  deportes: {
    titulo: "Deportes en la naturaleza",
    descripcion:
      "Nado en aguas abiertas, trekking, escalada y kayak en el predio de Tristán Suárez. Sábados, domingos y feriados: reservá o armá tu actividad a medida.",
  },
  cotizar: {
    titulo: "Cotizá tu visita",
    descripcion:
      "Calculá cuánto sale pasar el día en Lago La Candelaria: fin de semana o día de semana, efectivo o transferencia, adultos y menores. Sin cobro por adelantado.",
  },
  "mi-reserva": {
    titulo: "Ver mi reserva",
    descripcion:
      "Con el código de tu reserva o el DNI usado al reservar, mirá los datos de tu visita a Lago La Candelaria y descargá el ticket.",
  },
  reserva: {
    titulo: "Reservá tu visita",
    descripcion:
      "Reservá tu visita a Lago La Candelaria: parrilla, playa o bungalow para el finde, campamentos para colegios y aventura. Te queda un ticket con QR.",
  },
} satisfies Record<string, Texto>

export const seoDeCategorias: Record<string, Texto> = {
  lago: {
    titulo: "Kayak, canoa y nado en el lago",
    descripcion:
      "Kayak triplo, canoa y nado en aguas abiertas en el lago del predio de Tristán Suárez, siempre con el personal en el agua. Para familias, colegios y grupos.",
  },
  "parque-aereo": {
    titulo: "Parque aéreo y tirolesa",
    descripcion:
      "Tirolesas, palestra, péndulo y puentes en el parque aéreo de Tristán Suárez. El personal coloca el arnés y marca cada turno. Para familias y grupos.",
  },
  canchas: {
    titulo: "Canchas de fútbol, vóley y tejo",
    descripcion:
      "Fútbol, vóley, fútbol tenis, tejo y plaza infantil, de uso libre, y caminatas guiadas por el personal, en el predio de Tristán Suárez.",
  },
  playa: {
    titulo: "Playa artificial, palapas y pileta",
    descripcion:
      "Playa artificial, pileta y juegos acuáticos en temporada, junto al lago, con palapas y gazebos para pasar el día en Tristán Suárez.",
  },
  parrillas: {
    titulo: "Parrillas y palapas para pasar el día",
    descripcion:
      "Parrillas numeradas, palapas del sector gazebo y una parrilla en cada bungalow, en el predio de Tristán Suárez. Para más de 18 personas, quincho.",
  },
  gazebos: {
    titulo: "Gazebos y palapas",
    descripcion:
      "Gazebos y palapas con sombra junto a la pileta y la playa, en el predio de Tristán Suárez, para pasar el día en familia o con tu grupo de amigos.",
  },
  bar: {
    titulo: "Bar de playa y restaurante",
    descripcion:
      "Restaurante y bar de playa en el mismo predio que las parrillas, en Tristán Suárez. Consultá online la carta del restaurante; el menú del bar se ve en el lugar.",
  },
}

export const seoDeEstadias: Record<string, Texto> = {
  bungalows: {
    titulo: "Bungalows con vista al lago",
    descripcion:
      "Cuatro casas para cuatro personas, con vista al lago, parrilla propia y pileta compartida, en Tristán Suárez. Se reservan por noche.",
  },
  campamento: {
    titulo: "Campamentos para colegios y grupos",
    descripcion:
      "Campamento para colegios y grupos en Tristán Suárez: jornada de aventura, carpa o dormis, con el lago, el parque aéreo y las canchas del predio.",
  },
  "pasar-el-dia": {
    titulo: "Pasar el día en el predio",
    descripcion:
      "Pasá el día en el predio de Tristán Suárez, de mañana a tarde y sin bungalow, carpa ni dormi: lago, parque aéreo, canchas y parrillas.",
  },
}

export const seoDeDeportes: Record<string, Texto> = {
  nado: {
    titulo: "Nado en aguas abiertas",
    descripcion:
      "Entrená y nadá en el lago de Tristán Suárez, con guardavidas: clases, nado libre, grupos y travesías. Sábados, domingos y feriados.",
  },
  trekking: {
    titulo: "Trekking y trail running",
    descripcion:
      "Circuito interpretativo de 2,5 km y senderos entre la arboleda y el lago, en Tristán Suárez: salidas guiadas, circuito libre y carreras de trail.",
  },
  escalada: {
    titulo: "Escalada y boulder",
    descripcion:
      "Muro de escalada con 10 vías de 10 metros y boulder con colchones de caída, en Tristán Suárez: clases, práctica libre, grupos y competencias.",
  },
  kayak: {
    titulo: "Kayak, stand up y canoa",
    descripcion:
      "Kayak individual y triple, stand up y canoas en el lago de Tristán Suárez: clases, remada libre, clubes, regatas y travesías, fines de semana y feriados.",
  },
}
