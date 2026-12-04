"use client"

import { CalendarCheck, CalendarClock, CalendarRange, Landmark, DoorOpen, Globe, LayoutGrid, MapPin, Martini, MessageCircle, Sailboat, Sun, UsersRound, UtensilsCrossed, Wallet, Wrench, type LucideIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"

import type { PanelId } from "@/lib/panel/roles"
import { cn } from "cn"

const iconos: Record<PanelId, LucideIcon> = {
  hoy: Sun,
  tesoreria: Landmark,
  ocupacion: CalendarRange,
  reservas: CalendarCheck,
  lugares: MapPin,
  puerta: DoorOpen,
  clientes: MessageCircle,
  caja: Wallet,
  bar: Martini,
  restaurante: UtensilsCrossed,
  actividades: Sailboat,
  sitio: Globe,
  general: LayoutGrid,
  usuarios: UsersRound,
  mantenimiento: Wrench,
  programacion: CalendarClock,
}

type PanelDelMenu = { id: PanelId; nombre: string; href: string; listo: boolean; bloque: "operacion" | "administracion" }

export function NavegacionPanel({ paneles }: { paneles: PanelDelMenu[] }) {
  const ruta = usePathname()
  // Gana el panel con la ruta más larga que coincide (Lugares dentro de Puerta, por ejemplo).
  const activo = paneles
    .filter((panel) => ruta === panel.href || ruta.startsWith(`${panel.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.id
  const operacion = paneles.filter((panel) => panel.bloque === "operacion")
  const administracion = paneles.filter((panel) => panel.bloque === "administracion")
  const nav = useRef<HTMLElement>(null)

  // Only the links scroll: keep the current panel's link in view (vertical on desktop,
  // horizontal on mobile).
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [activo])

  return (
    <nav ref={nav} aria-label="Paneles" className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {operacion.map((panel) => (
        <Enlace key={panel.id} panel={panel} activo={panel.id === activo} />
      ))}
      {administracion.length ? (
        <>
          <p className="mt-3 hidden border-t border-white/15 px-3 pt-4 pb-1 text-[0.7rem] font-bold tracking-[0.14em] text-white/55 uppercase lg:block">Administración</p>
          {administracion.map((panel) => (
            <Enlace key={panel.id} panel={panel} activo={panel.id === activo} />
          ))}
        </>
      ) : null}
    </nav>
  )
}

function Enlace({ panel, activo }: { panel: PanelDelMenu; activo: boolean }) {
  const Icono = iconos[panel.id]
  const clases = "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold"
  if (!panel.listo) {
    return (
      <span className={cn(clases, "cursor-default text-white/45")} aria-disabled>
        <Icono className="size-4" aria-hidden />
        {panel.nombre}
        <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[0.65rem] tracking-wide uppercase">Pronto</span>
      </span>
    )
  }
  return (
    <Link href={panel.href} aria-current={activo ? "page" : undefined} className={cn(clases, activo ? "bg-panel-naranja text-white" : "text-white/85 hover:bg-white/10")}>
      <Icono className="size-4" aria-hidden />
      {panel.nombre}
    </Link>
  )
}
