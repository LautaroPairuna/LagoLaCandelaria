import { AtSign, Mail, MapPin, MessageCircle, Phone, Settings } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { BotonReservar } from "@/components/site-header"
import { LogoMark } from "@/components/logo-mark"
import { canalesDe } from "@/lib/contenido/derivados"
import type { Contacto, Inicio } from "@/lib/contenido/secciones"
import { direccion, mapUrl, nav } from "@/lib/site"

const enlace = "underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
const titulo = "text-xs font-bold tracking-[0.16em] text-[#b9d3b4] uppercase"

export function SiteFooter({ inicio, contacto }: { inicio: Inicio; contacto: Contacto }) {
  const canales = Object.fromEntries(canalesDe(contacto).map((canal) => [canal.id, canal]))
  const externo = (href: string) => (href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})

  return (
    <footer className="relative z-20 bg-[#23402b] text-[#eef3ea]">
      <div data-revelar="grupo" className="mx-auto grid max-w-[1600px] gap-10 px-5 py-12 md:grid-cols-2 md:px-8 md:py-16 lg:grid-cols-[1.4fr_0.8fr_1.2fr_1fr] 2xl:px-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange">
            <LogoMark className="size-14" />
            <span className="text-sm font-bold tracking-[0.14em] uppercase">Lago La Candelaria</span>
          </Link>
          <p className="font-display mt-5 max-w-sm text-2xl leading-tight tracking-tight text-white">{inicio.frasePie}</p>
          <BotonReservar className="mt-6 h-12 px-6" />
        </div>

        <nav aria-label="Secciones del sitio">
          <h2 className={titulo}>El lago</h2>
          <ul className="mt-4 space-y-2.5">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={enlace}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={titulo}>Escribinos</h2>
          <ul aria-label="Datos de contacto" className="mt-4 space-y-3.5">
            <Dato icono={<MessageCircle className="size-4" aria-hidden />} etiqueta="WhatsApp · Finde y bungalows">
              <a href={canales.whatsapp.href} className={enlace} {...externo(canales.whatsapp.href)}>
                {contacto.whatsapp}
              </a>
            </Dato>
            <Dato icono={<MessageCircle className="size-4" aria-hidden />} etiqueta="WhatsApp · Colegios y deportes">
              <a href={canales.whatsappGrupos.href} className={enlace} {...externo(canales.whatsappGrupos.href)}>
                {contacto.whatsappGrupos}
              </a>
            </Dato>
            <Dato icono={<Phone className="size-4" aria-hidden />} etiqueta="Teléfono">
              <a href={canales.phone.href} className={enlace}>
                {contacto.telefonoFijo}
              </a>
            </Dato>
            <Dato icono={<Mail className="size-4" aria-hidden />} etiqueta="Correo">
              <a href={canales.mail.href} className={`break-all ${enlace}`}>
                {contacto.email}
              </a>
            </Dato>
          </ul>
        </div>

        <div>
          <h2 className={titulo}>Dónde estamos</h2>
          <ul className="mt-4 space-y-3.5">
            <Dato icono={<MapPin className="size-4" aria-hidden />} etiqueta="Dirección">
              <a href={mapUrl} className={enlace} target="_blank" rel="noreferrer">
                {direccion}
              </a>
            </Dato>
            <Dato icono={<AtSign className="size-4" aria-hidden />} etiqueta="Instagram">
              <a href={canales.instagram.href} className={enlace} {...externo(canales.instagram.href)}>
                @{contacto.instagram}
              </a>
            </Dato>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm text-[#b9d3b4] md:px-8 2xl:px-12">
          <p>
            © {new Date().getFullYear()} Lago La Candelaria · Tristán Suárez
          </p>
          <div className="flex items-center gap-4">
            <p>{inicio.cierrePie}</p>
            <Link
              href="/panel"
              rel="nofollow"
              aria-label="Acceder al panel interno"
              title="Panel interno"
              className="grid size-9 place-items-center rounded-full border border-white/15 text-white/50 transition hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              <Settings className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

    </footer>
  )
}

function Dato({ icono, etiqueta, children }: { icono: ReactNode; etiqueta: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-white/8 text-[#b9d3b4]">{icono}</span>
      <span className="min-w-0">
        <span className="block text-xs text-[#b9d3b4]">{etiqueta}</span>
        <span className="font-semibold">{children}</span>
      </span>
    </li>
  )
}
