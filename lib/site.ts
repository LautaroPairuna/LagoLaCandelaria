export const place = "Tristán Suárez, partido de Ezeiza"
export const hectares = "27 hectáreas"
export const calle = "Blas Parera 6100"
export const localidad = "Tristán Suárez"
export const direccion = `${calle}, ${localidad}`

export const nav = [
  { href: "/propuestas", label: "Propuestas" },
  { href: "/actividades", label: "Actividades" },
  { href: "/instalaciones", label: "Instalaciones" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/el-lugar", label: "El lugar" },
  { href: "/contacto", label: "Contacto" },
  { href: "/mi-reserva", label: "Ver mi reserva" },
] as const

export const slugsDeActividades = ["lago", "parque-aereo", "playa", "canchas"]

export const fichasDeInstalaciones: { tipo: "categoria" | "estadia"; slug: string }[] = [
  { tipo: "categoria", slug: "parrillas" },
  { tipo: "categoria", slug: "gazebos" },
  { tipo: "categoria", slug: "playa" },
  { tipo: "estadia", slug: "bungalows" },
  { tipo: "categoria", slug: "bar" },
]

export const mapUrl =
  "https://www.google.com/maps/place/Lago+La+Candelaria/@-34.8495886,-58.6060408,17z/data=!3m1!4b1!4m6!3m5!1s0x95bcdb11cd937a39:0x5fa0bb17951d6f48!8m2!3d-34.8495886!4d-58.6060408!16s%2Fg%2F11nrrb8g4y"

export const mapPoint = {
  lat: -34.8495886,
  lng: -58.6060408,
} as const

export const googleRating = {
  score: 4.7,
  count: 738,
} as const

export const visitTypes = [
  { value: "familia", label: "Finde en familia" },
  { value: "campamento", label: "Campamento estudiantil" },
  { value: "egresados", label: "Viaje de egresados" },
  { value: "educativa", label: "Salida educativa" },
  { value: "bungalows", label: "Bungalows" },
  { value: "restaurante", label: "Restaurante o sector" },
  { value: "otra", label: "Otra consulta" },
] as const

export type VisitType = (typeof visitTypes)[number]["value"]
