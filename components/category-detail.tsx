import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowDown, ArrowLeft, CalendarDays, Clock, Layers, Shield, UserRound, Users, type LucideIcon } from "lucide-react"

import { ButtonLink } from "@/components/button-link"
import { CarruselDeFotos } from "@/components/carrusel-de-fotos"
import { Foto } from "@/components/foto"
import { GroundsPlan } from "@/components/grounds-plan"
import { RestaurantCatalog, type RestaurantMenuItem } from "@/components/restaurant-catalog"
import { reserveHref, type Category, type FactId, type Photo, type Subactivity } from "@/lib/categories"
import { esFotoDeMuestra } from "@/lib/fotos"

const factIcons: Record<FactId, LucideIcon> = {
  seguridad: Shield,
  edades: Users,
  instructor: UserRound,
  horario: Clock,
  variantes: Layers,
}

export function CategoryDetail({
  category,
  others,
  collectionHref = "/actividades",
  collectionLabel = "Todas las actividades",
  othersLabel = "Otras actividades",
  otherBase = "/categorias",
  showReserve,
  compact = false,
  restaurantMenu,
}: {
  category: Category
  others: Category[]
  collectionHref?: string
  collectionLabel?: string
  othersLabel?: string
  otherBase?: string
  showReserve?: boolean
  compact?: boolean
  restaurantMenu?: RestaurantMenuItem[]
}) {
  if (compact) {
    return (
      <InformativeDetail
        category={category}
        others={others}
        collectionHref={collectionHref}
        collectionLabel={collectionLabel}
        othersLabel={othersLabel}
        otherBase={otherBase}
        restaurantMenu={restaurantMenu}
      />
    )
  }

  const canReserve = showReserve ?? Boolean(category.reserve)
  return (
    <article className="bg-foam text-ink">
      <header className="relative flex min-h-[78svh] items-end overflow-hidden text-cream">
        <Foto
          src={category.banner.src}
          alt={category.banner.alt}
          prioridad
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: category.banner.position ?? "center" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/30 to-black/25" />
        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-5 pt-32 pb-12 md:px-8 md:pb-16">
          <p className="text-sm">
            <Link href={collectionHref} className="text-cream/90 underline-offset-4 hover:underline">
              ← {collectionLabel}
            </Link>
          </p>
          <p className="mt-6 text-xs font-semibold tracking-[0.2em] text-cream/80 uppercase">
            {category.kicker}
          </p>
          <h1 className="font-display mt-3 max-w-4xl text-[clamp(2.2rem,4vw,3.4rem)] leading-[1] tracking-[-0.03em]">
            {category.title}
          </h1>
        </div>
      </header>

      <section data-revelar className="mx-auto max-w-[1600px] px-5 py-14 md:px-8 md:py-20">
        <p className="max-w-3xl text-lg leading-relaxed text-ink/85 md:text-xl">{category.intro}</p>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {category.facts.map((fact) => {
            const Icon = factIcons[fact.id]
            return (
              <li key={fact.id} className="rounded-[1.15rem] bg-cream px-4 py-4 ring-1 ring-ink/10">
                <Icon className="size-5 text-lake-ink" aria-hidden />
                <p className="mt-3 text-[0.7rem] font-semibold tracking-[0.16em] text-text-muted uppercase">
                  {fact.label}
                </p>
                <p className="mt-1.5 text-sm leading-snug">{fact.value}</p>
              </li>
            )
          })}
        </ul>

        <nav className="mt-8 flex flex-wrap gap-2" aria-label="Subactividades">
          {category.subactivities.map((item) => (
            <a
              key={item.slug}
              href={`#${item.slug}`}
              className="rounded-full bg-lake-soft px-3 py-1.5 text-sm font-semibold text-lake-ink"
            >
              {item.chip}
            </a>
          ))}
        </nav>
      </section>

      <section data-revelar aria-labelledby="detalle" className="mx-auto max-w-[1600px] px-5 pb-6 md:px-8">
        <h2 id="detalle" className="font-display text-4xl tracking-tight md:text-5xl">
          Cómo se hace
        </h2>
        <div className="mt-8">
          {category.subactivities.map((item, index) => (
            <SubactivityBlock key={item.slug} item={item} index={index} categoryTitle={category.title} />
          ))}
        </div>
      </section>

      <section data-revelar className="border-t border-ink/10 bg-cream">
        <div className="mx-auto grid max-w-[1600px] gap-12 px-5 py-16 md:grid-cols-2 md:px-8 md:py-20">
          <div>
            <p className="kicker">Infraestructura</p>
            <h2 className="font-display mt-3 text-4xl tracking-tight">Con qué se brinda</h2>
            <ul className="mt-6">
              {category.infrastructure.map((item) => (
                <li key={item.name} className="border-t border-ink/15 py-4">
                  <p className="font-display text-2xl tracking-tight">{item.name}</p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/75">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">Cuidado</p>
            <h2 className="font-display mt-3 text-4xl tracking-tight">{category.safetyTitle}</h2>
            <ol className="mt-6 space-y-4">
              {category.safety.map((step, index) => (
                <li key={step} className="grid grid-cols-[2.5rem_1fr] gap-3 border-t border-ink/15 pt-4">
                  <span className="font-display text-lake-ink">0{index + 1}</span>
                  <p className="leading-relaxed text-ink/80">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {category.grounds ? <GroundsPlan grounds={category.grounds} /> : null}

      {canReserve && category.reserve ? (
        <section data-revelar className="texture-contour text-cream">
          <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-6 px-5 py-16 md:px-8 md:py-24">
            <h2 className="font-display max-w-3xl text-3xl leading-[1.05] tracking-tight md:text-4xl">
              Cuando esta sea la opción, sigue la reserva.
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-cream/85">
              Acá no se confirma la fecha ni hay un pago. El botón abre la consulta con esta opción ya marcada. El equipo la cierra por teléfono.
            </p>
            <ButtonLink
              href={reserveHref(category)}
              className="h-auto min-h-14 px-8 py-3 text-center text-lg whitespace-normal"
            >
              ¡Quiero reservar esta opción!
            </ButtonLink>
          </div>
        </section>
      ) : null}

      <OthersList others={others} othersLabel={othersLabel} otherBase={otherBase} />
    </article>
  )
}

function InformativeDetail({
  category,
  others,
  collectionHref,
  collectionLabel,
  othersLabel,
  otherBase,
  restaurantMenu,
}: {
  category: Category
  others: Category[]
  collectionHref: string
  collectionLabel: string
  othersLabel: string
  otherBase: string
  restaurantMenu?: RestaurantMenuItem[]
}) {
  const heroPhotos = fotosUnicas([category.banner, ...category.subactivities.flatMap((item) => item.photos)], 8, category.banner)
  // 1-2 actividades o 4: dos columnas (cuadrícula pareja); 3 o 5+: tres columnas en pantallas grandes.
  const items = category.subactivities.length
  const datosClave: DatoClave[] = (["horario", "edades", "seguridad"] as const).flatMap((id) => {
    const fact = category.facts.find((item) => item.id === id)
    return fact ? [{ icono: factIcons[id], etiqueta: fact.label, valor: fact.value }] : []
  })
  const columns = items <= 2 || items === 4 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"

  return (
    <article className="bg-foam text-ink">
      <HeroFicha fotos={heroPhotos} etiqueta={`Fotos de ${category.title}`} elemento="header">
        <FichaLateral
          volverHref={collectionHref}
          volverEtiqueta={collectionLabel}
          kicker={category.kicker}
          titulo={category.title}
          resumen={category.summary}
          datos={datosClave}
          reservaHref={category.reserve ? reserveHref(category) : undefined}
          verHref="#actividades-en-detalle"
          verEtiqueta="Ver actividades"
        />
      </HeroFicha>

      <section data-revelar aria-labelledby="actividades-en-detalle" className="mx-auto max-w-[1600px] px-5 py-12 md:px-8 md:py-16">
        <h2 id="actividades-en-detalle" className="font-display text-3xl tracking-tight">
          Actividades en detalle
        </h2>
        <ul className={`mt-6 grid gap-5 ${columns}`}>
          {category.subactivities.map((item, index) => (
            <ActivityCard key={item.slug} item={item} index={index} fallback={category.banner} />
          ))}
        </ul>
      </section>

      {restaurantMenu ? <RestaurantCatalog items={restaurantMenu} /> : null}

      <div className="detail-aside">
        <OthersList others={others} othersLabel={othersLabel} otherBase={otherBase} compact />
      </div>
    </article>
  )
}

/// Cabecera de ficha en dos mitades: la ficha a la izquierda sobre fondo crema y el carrusel
/// ocupando por completo la mitad derecha. En celular se apilan: foto abajo del header fijo y la ficha debajo.
export function HeroFicha({
  fotos,
  etiqueta,
  elemento: Elemento = "section",
  children,
}: {
  fotos: Photo[]
  etiqueta: string
  elemento?: "header" | "section"
  children: ReactNode
}) {
  return (
    <Elemento className="bg-panel-verde text-cream md:grid md:min-h-[min(88svh,820px)] md:grid-cols-2">
      <div className="relative mt-20 aspect-[4/3] md:order-2 md:mt-0 md:aspect-auto">
        <CarruselDeFotos
          fotos={fotos}
          sizes="(min-width: 768px) 50vw, 100vw"
          etiqueta={etiqueta}
          prioridad
          autoavance
          controles="abajo"
          className="absolute inset-0"
        />
      </div>
      <div className="rise hero-ficha-texto px-5 py-8 md:order-1 md:flex md:flex-col md:pt-32 md:pr-12 md:pb-10">
        {children}
      </div>
    </Elemento>
  )
}

export type DatoClave = { icono: LucideIcon; etiqueta: string; valor: string }

/// Columna izquierda de la ficha: título, datos clave, accesos y acciones.
export function FichaLateral({
  volverHref,
  volverEtiqueta,
  kicker,
  titulo,
  resumen,
  datos,
  reservaHref,
  verHref,
  verEtiqueta,
}: {
  volverHref: string
  volverEtiqueta: string
  kicker: string
  titulo: string
  resumen: string
  datos: DatoClave[]
  reservaHref?: string
  verHref: string
  verEtiqueta: string
}) {
  return (
    <div className="flex flex-col gap-8 md:flex-1">
      <Link href={volverHref} className="inline-flex items-center gap-2 self-start text-sm font-semibold text-cream/75 hover:text-cream">
        <ArrowLeft className="size-4" aria-hidden />
        {volverEtiqueta}
      </Link>

      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-cream/65 uppercase">{kicker}</p>
        <h1 className="font-display mt-3 text-[clamp(2.2rem,4vw,3.4rem)] leading-[1] tracking-[-0.03em]">{titulo}</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-cream/80">{resumen}</p>
      </div>

      {datos.length > 0 ? (
        <div className="border-t border-white/15 pt-6">
          <ul className={`grid max-w-xl gap-4 ${datos.length === 2 ? "sm:grid-cols-2" : ""}`}>
            {datos.map((dato) => {
              const Icono = dato.icono
              return (
                <li key={dato.etiqueta} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-cream">
                    <Icono className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[0.7rem] font-semibold tracking-wide text-cream/60 uppercase">{dato.etiqueta}</p>
                    <p className="line-clamp-2 text-sm leading-snug">{dato.valor}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-auto">
        {reservaHref ? (
          <Link
            href={reservaHref}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange px-6 font-extrabold whitespace-nowrap text-sobre-naranja shadow-[0_8px_22px_rgba(20,25,20,0.22)] transition hover:bg-orange-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            <CalendarDays className="size-[1.15em]" aria-hidden />
            Reservar
          </Link>
        ) : null}
        <a href={verHref} className="inline-flex items-center gap-2 text-sm font-semibold text-cream/75 hover:text-cream">
          {verEtiqueta}
          <ArrowDown className="size-4" aria-hidden />
        </a>
      </div>
    </div>
  )
}

function briefText(text: string) {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [text]
  return sentences.slice(0, 2).join(" ").trim()
}

/// Fotos sin repetir y sin las de banco de imágenes. Si no queda ninguna, usa `respaldo`.
function fotosUnicas(fotos: Photo[], maximo: number, respaldo: Photo) {
  const elegidas: Photo[] = []
  for (const foto of fotos) {
    if (esFotoDeMuestra(foto.src) || elegidas.some((elegida) => elegida.src === foto.src)) continue
    elegidas.push(foto)
    if (elegidas.length === maximo) break
  }
  return elegidas.length > 0 ? elegidas : [respaldo]
}

function ActivityCard({ item, index, fallback }: { item: Subactivity; index: number; fallback: Photo }) {
  const photos = fotosUnicas(item.photos, 6, fallback)

  return (
    <li
      id={item.slug}
      className="scroll-mt-24 flex flex-col overflow-hidden rounded-[1.2rem] bg-white shadow-[0_10px_28px_rgba(58,53,48,0.08)] ring-1 ring-black/5"
    >
      <CarruselDeFotos
        fotos={photos}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        etiqueta={`Fotos de ${item.name}`}
        className="aspect-[4/3]"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-lake-ink">0{index + 1}</span>
          {item.chip ? (
            <span className="rounded-full bg-lake-soft px-2.5 py-1 text-xs font-semibold text-lake-ink">{item.chip}</span>
          ) : null}
        </div>
        <h2 className="font-display mt-2 text-2xl leading-tight tracking-tight">{item.name}</h2>
        <p className="mt-2 text-base leading-relaxed text-ink/75">{briefText(item.how)}</p>
      </div>
    </li>
  )
}

function SubactivityBlock({
  item,
  index,
  categoryTitle,
}: {
  item: Subactivity
  index: number
  categoryTitle: string
}) {
  return (
    <section data-revelar
      id={item.slug}
      className="scroll-mt-24 grid items-center gap-6 border-t border-ink/15 py-10 md:grid-cols-2 md:gap-10 md:py-14"
    >
      <div className={index % 2 === 1 ? "md:order-2" : undefined}>
        <p className="kicker">
          0{index + 1} — {categoryTitle}
        </p>
        <h3 className="font-display mt-3 text-4xl tracking-tight md:text-5xl">{item.name}</h3>
        <p className="mt-4 text-lg leading-relaxed text-ink/80">{item.how}</p>
      </div>
      <div className={`grid gap-3 ${index % 2 === 1 ? "md:order-1" : ""}`}>
        {item.photos.map((photo, photoIndex) => (
          <Foto
            key={`${item.slug}-${photoIndex}`}
            src={photo.src}
            alt={photo.alt}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="aspect-[4/3] w-full rounded-[1.15rem] object-cover"
            style={{ objectPosition: photo.position ?? "center" }}
          />
        ))}
      </div>
    </section>
  )
}

function OthersList({
  others,
  othersLabel,
  otherBase,
  compact = false,
}: {
  others: Category[]
  othersLabel: string
  otherBase: string
  compact?: boolean
}) {
  return (
    <section data-revelar className={`mx-auto max-w-[1600px] px-5 md:px-8 ${compact ? "py-8" : "py-14"}`}>
      <p className="kicker">{othersLabel}</p>
      <ul className="mt-3 border-t border-ink/15">
        {others.map((item) => (
          <li key={item.slug} className="border-b border-ink/15">
            <Link
              href={`${otherBase}/${item.slug}`}
              className="group flex items-baseline justify-between gap-6 py-3"
            >
              <span className="font-display text-2xl tracking-tight group-hover:text-lake-ink md:text-3xl">
                {item.title}
              </span>
              <span aria-hidden className="text-ink/40">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
