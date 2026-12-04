import type { Modulo } from "@/generated/prisma/enums"
import { telefonoDelPredio } from "@/lib/contenido/campos"
import type { Contacto } from "@/lib/contenido/secciones"

/// Lo que el sitio arma a partir de los datos de contacto: enlaces, canales y teléfonos.

export type IdDeCanal = "whatsapp" | "whatsappGrupos" | "phone" | "mail" | "facebook" | "instagram" | "youtube" | "tiktok"
export type Canal = { id: IdDeCanal; label: string; detail: string; href: string }

export function enlaceWhatsapp(numero: string, mensaje?: string) {
  const telefono = telefonoDelPredio(numero)
  const base = `https://wa.me/${telefono?.whatsapp ?? numero.replace(/\D/g, "")}`
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base
}

function tel(numero: string) {
  return `tel:${telefonoDelPredio(numero)?.e164 ?? numero.replace(/\D/g, "")}`
}

export function telefonosDe(contacto: Contacto) {
  return [
    { label: contacto.whatsapp, href: tel(contacto.whatsapp) },
    { label: contacto.telefonoFijo, href: tel(contacto.telefonoFijo) },
  ]
}

const modulosDeGrupos: Modulo[] = ["CAMPAMENTO", "SALIDA_EDUCATIVA", "VIAJE_EGRESADOS", "ACTIVIDAD_AVENTURA", "NADO"]

/// Colegios, campamentos, egresados y deportes van a un WhatsApp; finde, bungalows y lo general, al otro.
export function whatsappDe(contacto: Contacto, modulo?: Modulo, mensaje?: string) {
  const numero = modulo && modulosDeGrupos.includes(modulo) ? contacto.whatsappGrupos : contacto.whatsapp
  return enlaceWhatsapp(numero, mensaje)
}

export function canalesDe(contacto: Contacto): Canal[] {
  return [
    { id: "whatsapp", label: "WhatsApp Finde y Bungalows", detail: contacto.whatsapp, href: enlaceWhatsapp(contacto.whatsapp) },
    { id: "whatsappGrupos", label: "WhatsApp Colegios y Deportes", detail: contacto.whatsappGrupos, href: enlaceWhatsapp(contacto.whatsappGrupos) },
    { id: "mail", label: "Gmail", detail: contacto.email, href: `mailto:${contacto.email}` },
    { id: "facebook", label: "Facebook", detail: `/${contacto.facebook}`, href: `https://www.facebook.com/${contacto.facebook}` },
    { id: "instagram", label: "Instagram", detail: `@${contacto.instagram}`, href: `https://www.instagram.com/${contacto.instagram}/` },
    { id: "youtube", label: "YouTube", detail: `@${contacto.youtube}`, href: `https://www.youtube.com/@${contacto.youtube}` },
    { id: "phone", label: "Teléfono fijo", detail: contacto.telefonoFijo, href: tel(contacto.telefonoFijo) },
    { id: "tiktok", label: "TikTok", detail: `@${contacto.tiktok}`, href: `https://www.tiktok.com/@${contacto.tiktok}` },
  ]
}
