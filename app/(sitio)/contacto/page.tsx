import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import type { ReactNode } from "react"

import { IconoDeRed } from "@/components/iconos-de-redes"
import { PageHero } from "@/components/page-hero"
import { PlaceMap } from "@/components/place-map"
import { canalesDe, type IdDeCanal } from "@/lib/contenido/derivados"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"
import { direccion, mapUrl } from "@/lib/site"

export const metadata = seoDePagina({ ...seoDePaginas.contacto, ruta: "/contacto" })

const enlace = "font-semibold underline-offset-4 hover:text-orange-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
const redes = ["instagram", "facebook", "tiktok", "youtube"] as const satisfies readonly IdDeCanal[]

export default async function ContactoPage() {
  const { paginasDelMenu, contacto } = await contenidoDelSitio()
  const encabezado = paginasDelMenu.contacto
  const canales = Object.fromEntries(canalesDe(contacto).map((canal) => [canal.id, canal]))

  return (
    <main className="bg-foam text-ink">
      <PageHero kicker={encabezado.kicker} title={encabezado.titulo}>
        {encabezado.texto}
      </PageHero>

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-5 pb-20 md:px-8 lg:grid-cols-2 lg:gap-8">
        <section data-revelar aria-label="Cómo llegar" className="relative flex min-h-[26rem] flex-col lg:min-h-[32rem]">
          <PlaceMap />
          <div className="pointer-events-none absolute bottom-5 left-5 z-10 max-w-[18rem] rounded-[1rem] bg-white p-4 shadow-[0_14px_34px_rgba(20,36,16,0.22)]">
            <p className="font-bold">Lago La Candelaria</p>
            <p className="mt-0.5 text-sm text-text-muted">{direccion}</p>
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="pointer-events-auto mt-3 inline-flex h-10 items-center rounded-full bg-orange px-4 text-sm font-extrabold text-sobre-naranja hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              Abrir en Google Maps
            </a>
          </div>
        </section>

        <div data-revelar="grupo" className="grid content-start gap-4">
          <ul aria-label="Datos de contacto" className="divide-y divide-ink/8 rounded-[1.3rem] bg-white px-2 shadow-[0_10px_28px_rgba(58,53,48,0.06)]">
            <Fila href={mapUrl} externo icono={<MapPin aria-hidden />} etiqueta="Dirección" valor={direccion} accion="Cómo llegar" />
            <Fila href={canales.whatsapp.href} externo icono={<MessageCircle aria-hidden />} etiqueta="WhatsApp · Finde y bungalows" valor={contacto.whatsapp} accion="Escribir" />
            <Fila href={canales.whatsappGrupos.href} externo icono={<MessageCircle aria-hidden />} etiqueta="WhatsApp · Colegios y deportes" valor={contacto.whatsappGrupos} accion="Escribir" />
            <Fila href={canales.phone.href} icono={<Phone aria-hidden />} etiqueta="Teléfono fijo" valor={contacto.telefonoFijo} accion="Llamar" />
            <Fila href={canales.mail.href} icono={<Mail aria-hidden />} etiqueta="Correo" valor={contacto.email} accion="Escribir" />
          </ul>

          <p className="flex flex-wrap items-center gap-x-5 gap-y-2 px-2 text-sm">
            <span className="text-text-muted">Seguinos</span>
            {redes.map((id) => (
              <a key={id} href={canales[id].href} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1.5 ${enlace}`}>
                <IconoDeRed red={id} className="size-4 text-orange-ink" />
                {canales[id].label}
              </a>
            ))}
          </p>

          <section aria-labelledby="duda-titulo" className="rounded-[1.3rem] bg-[#23402b] p-6 text-cream">
            <h2 id="duda-titulo" className="font-display text-2xl tracking-tight">
              ¿Tenés una duda?
            </h2>
            <p className="mt-1 text-cream/80">Escribinos al WhatsApp que corresponda y te respondemos.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <BotonWhatsapp href={canales.whatsapp.href}>Finde y bungalows</BotonWhatsapp>
              <BotonWhatsapp href={canales.whatsappGrupos.href}>Colegios, campamentos y deportes</BotonWhatsapp>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

function Fila({ href, externo = false, icono, etiqueta, valor, accion }: { href: string; externo?: boolean; icono: ReactNode; etiqueta: string; valor: string; accion: string }) {
  return (
    <li>
      <a
        href={href}
        {...(externo ? { target: "_blank", rel: "noreferrer" } : {})}
        className="group flex items-center gap-4 rounded-xl px-3 py-4 transition hover:bg-foam focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange"
      >
        <span className="text-orange-ink [&_svg]:size-[1.15rem]">{icono}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-text-muted">{etiqueta}</span>
          <span className="block font-semibold [overflow-wrap:anywhere]">{valor}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm text-text-muted transition group-hover:text-orange-ink">
          {accion}
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" aria-hidden />
        </span>
      </a>
    </li>
  )
}

function BotonWhatsapp({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-10 items-center gap-2 rounded-full border border-cream/35 px-4 text-sm font-bold text-cream transition hover:border-cream hover:bg-cream hover:text-[#23402b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
    >
      <MessageCircle className="size-4" aria-hidden />
      {children}
    </a>
  )
}
