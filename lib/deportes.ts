import type { Photo } from "@/lib/categories"
import { enlaceDeReserva } from "@/lib/propuestas"

export type Modalidad = { titulo: string; texto: string }

export type Deporte = {
  slug: string
  nombre: string
  lead: string
  chip: string
  fotos: Photo[]
  /// Enlace al flujo de reserva: el nado tiene el suyo; el resto se coordina con los profes.
  reserva: string
  modalidades: Modalidad[]
}

const CHIP = "Sábados, domingos y feriados"
const reservaActividades = enlaceDeReserva("aventura", "actividades")

export const deportes: Deporte[] = [
  {
    slug: "nado",
    nombre: "Nado en aguas abiertas",
    lead: "Entrenamientos y travesías en el espejo de agua del Lago, con guardavidas.",
    chip: CHIP,
    fotos: [
      { src: "/activities/nado-grupo.jpg", alt: "Grupo de nadadores en el lago." },
      { src: "/activities/nado-boya.jpg", alt: "Nadadores rodeando una boya en el lago." },
      { src: "/activities/nado-muelle.jpg", alt: "Nadadores junto al muelle del lago." },
    ],
    reserva: enlaceDeReserva("aventura", "nado"),
    modalidades: [
      { titulo: "Clases y entrenamiento", texto: "Técnica, respiración y orientación en el lago, y un plan para llegar a tu primera travesía." },
      { titulo: "Nado libre con guardavidas", texto: "Venís cuando podés y nadás a tu ritmo, sin depender de armar un grupo." },
      { titulo: "Natatorios y profes con su grupo", texto: "Traé a tu equipo a entrenar en aguas abiertas, con guardavidas y espacio reservado." },
      { titulo: "Carreras y travesías", texto: "Para organizadores: el lago, largada y llegada, guardavidas y servicios para tu evento." },
    ],
  },
  {
    slug: "trekking",
    nombre: "Trekking",
    lead: "Caminata por el circuito interpretativo de 2,5 km y los senderos del predio, entre la arboleda y el lago.",
    chip: CHIP,
    fotos: [
      { src: "/activities/tirolesa.jpg", alt: "Monte y pradera del predio, el paisaje que recorre la caminata.", position: "center 30%" },
      { src: "/activities/campamentos.jpg", alt: "Camino, agua y campo vistos desde arriba en el predio." },
    ],
    reserva: reservaActividades,
    modalidades: [
      { titulo: "Clases y salidas guiadas", texto: "Trail running para aprender a correr solo, y caminata interpretativa con un profe del Lago." },
      { titulo: "Circuito libre", texto: "2,5 km para caminar o correr a tu ritmo, cuando quieras." },
      { titulo: "Running teams y profes con su grupo", texto: "Traé a tu team a entrenar en los senderos, entre la arboleda y el lago." },
      { titulo: "Carreras de trail", texto: "Para organizadores: circuitos, largada y llegada, y los servicios del predio." },
    ],
  },
  {
    slug: "escalada",
    nombre: "Escalada",
    lead: "Muro de escalada con 10 vías de 10 metros de altura, y boulder: escalada baja con colchones de caída.",
    chip: CHIP,
    fotos: [
      { src: "/activities/palestra-pared.jpg", alt: "Pared del muro de escalada." },
      { src: "/activities/palestra-rosa.jpg", alt: "Escalador en el muro de escalada." },
      { src: "/activities/palestra-nino.jpg", alt: "Un chico escalando." },
    ],
    reserva: reservaActividades,
    modalidades: [
      { titulo: "Clases para grandes y chicos", texto: "Iniciación con instructor (equipo, nudos y técnica) y escuelita para chicos, jugando." },
      { titulo: "Boulder libre", texto: "Entrenás a tu ritmo sobre colchones de caída, sin necesitar compañero." },
      { titulo: "Gimnasios y profes con su grupo", texto: "Traé a tu grupo a escalar en la pared del Lago, al aire libre." },
      { titulo: "Encuentros y competencias", texto: "Para organizadores: torneos de boulder y encuentros de escalada en el predio." },
    ],
  },
  {
    slug: "kayak",
    nombre: "Kayak",
    lead: "Kayak individual y triple, stand up y canoas para recorrer el lago.",
    chip: CHIP,
    fotos: [
      { src: "/activities/kayak-rojo.jpg", alt: "Kayak rojo sobre el lago." },
      { src: "/activities/kayak-grupo.jpg", alt: "Grupo remando en kayak." },
      { src: "/activities/kayak-muelle.jpg", alt: "Kayaks junto al muelle." },
    ],
    reserva: reservaActividades,
    modalidades: [
      { titulo: "Clases para chicos y grandes", texto: "Los chicos aprenden a remar jugando; los grandes, técnica de kayak, stand up y canoa." },
      { titulo: "Remada libre", texto: "Salís a recorrer el lago cuando quieras, solo o acompañado." },
      { titulo: "Clubes y profes con su grupo", texto: "Traé a tu club o a tus alumnos a remar en el lago, con espacio reservado." },
      { titulo: "Regatas y travesías", texto: "Para organizadores: el lago, largada y llegada, y los servicios para tu evento." },
    ],
  },
]

export function getDeporte(slug: string) {
  return deportes.find((deporte) => deporte.slug === slug)
}

/// Las dos primeras modalidades son para participar (días y horarios); las dos últimas, para grupos y organizadores.
export function etiquetaDeModalidad(indice: number) {
  return indice < 2 ? "Consultar días y horarios" : "Escribinos"
}

export function cantidadDePropuestas(deporte: Deporte) {
  return `${deporte.modalidades.length} propuestas`
}
