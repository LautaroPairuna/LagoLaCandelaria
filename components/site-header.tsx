"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeftIcon, CalendarDays, MenuIcon } from "lucide-react"

import { LogoMark } from "@/components/logo-mark"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { enlaceDeReserva } from "@/lib/propuestas"
import { nav } from "@/lib/site"
import { cn } from "cn"

export function BotonReservar({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      href={enlaceDeReserva()}
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-orange font-extrabold whitespace-nowrap text-sobre-naranja shadow-[0_8px_22px_rgba(20,25,20,0.22)] transition hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange",
        className,
      )}
    >
      <CalendarDays className="size-[1.15em]" aria-hidden />
      Reservar
    </Link>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [path, setPath] = useState(pathname)

  if (path !== pathname) {
    setPath(pathname)
    setOpen(false)
  }

  // Sobre el video de la portada el header va transparente hasta que se baja un poco.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const sobreVideo = pathname === "/" && !scrolled
  const activo = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,color] duration-300",
        sobreVideo ? "bg-transparent text-cream" : "bg-cream text-ink shadow-[0_8px_24px_rgba(58,53,48,0.08)]",
      )}
    >
      <div className="flex h-20 items-center justify-between gap-3 px-4 sm:gap-6 sm:px-5 md:px-8 2xl:px-12">
        <Link href="/" aria-label="Lago La Candelaria, inicio" className="flex h-16 min-w-0 shrink-0 items-center gap-3">
          {/* Envuelto: el <picture> del logo es `contents` y sus <source> sumarían huecos al flex. */}
          <span className="size-12 shrink-0 sm:size-14">
            <LogoMark priority className="size-full" />
          </span>
          {/* En los celulares más angostos queda solo el logo, que ya lleva el nombre. */}
          <span className="hidden max-w-32 text-xs min-[420px]:block leading-tight font-bold tracking-[0.12em] uppercase sm:max-w-none sm:text-base sm:tracking-[0.14em] xl:text-sm 2xl:text-base">
            Lago La Candelaria
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex 2xl:gap-2" aria-label="Menú principal">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={activo(item.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-2 text-[0.95rem] font-semibold whitespace-nowrap 2xl:px-3.5 2xl:text-base transition aria-[current=page]:text-orange-ink aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8 focus-visible:outline-2 focus-visible:outline-orange",
                sobreVideo ? "hover:bg-white/15" : "hover:bg-green-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
          <BotonReservar className={cn("ml-4 h-12 px-6 2xl:ml-6", sobreVideo && "ring-2 ring-cream")} />
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 xl:hidden">
          <BotonReservar className={cn("h-11 px-3.5 text-[0.95rem] sm:px-4", sobreVideo && "ring-2 ring-cream")} />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className={cn(
                    "size-12 rounded-full",
                    sobreVideo ? "text-cream hover:bg-white/15 focus-visible:bg-white/15" : "text-ink hover:bg-green-soft focus-visible:bg-green-soft",
                  )}
                />
              }
            >
              <MenuIcon className="size-8" strokeWidth={2.25} />
              <span className="sr-only">Abrir menú</span>
            </SheetTrigger>
            <SheetContent
              side="right"
              showCloseButton={false}
              className="w-full border-0 bg-cream text-ink data-[side=right]:w-full data-[side=right]:max-w-none data-[side=right]:border-0 data-[side=right]:sm:max-w-[28rem]"
            >
              <div className="flex h-full flex-col overflow-y-auto px-5 pt-5 pb-8 sm:px-7">
                <SheetHeader className="flex-row items-center justify-between gap-4 p-0">
                  <div>
                    <SheetTitle className="font-display text-3xl leading-none tracking-tight text-ink">Lago La Candelaria</SheetTitle>
                    <SheetDescription className="sr-only">Menú principal del sitio</SheetDescription>
                  </div>
                  <SheetClose
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="h-12 shrink-0 gap-2 bg-white px-5 text-base font-extrabold shadow-[0_7px_22px_rgba(58,53,48,0.10)]"
                      />
                    }
                  >
                    <ArrowLeftIcon className="size-6" />
                    Volver
                  </SheetClose>
                </SheetHeader>
                <nav className="mt-8 grid gap-3" aria-label="Menú principal">
                  {nav.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={activo(item.href) ? "page" : undefined}
                      className="inline-flex min-h-14 items-center justify-center rounded-full bg-white px-6 text-xl font-extrabold shadow-[0_7px_22px_rgba(58,53,48,0.10)] aria-[current=page]:text-orange-ink"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <BotonReservar onClick={() => setOpen(false)} className="min-h-14 px-6 text-xl" />
                </nav>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
