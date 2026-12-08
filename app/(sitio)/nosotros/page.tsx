import { Foto } from "@/components/foto"
import { Stars } from "@/components/google-reviews"
import { PageHero } from "@/components/page-hero"
import { contenidoDelSitio } from "@/lib/contenido/leer"
import { seoDePagina, seoDePaginas } from "@/lib/seo"
import { mapUrl } from "@/lib/site"
import { cn } from "cn"

export const metadata = seoDePagina({ ...seoDePaginas.nosotros, ruta: "/nosotros" })

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join("")
}

export default async function NosotrosPage() {
  const { inicio, resenas } = await contenidoDelSitio()
  const [principal, ...otras] = inicio.fotosDelEquipo.map((item) => item.foto)
  const chicas = otras.slice(0, 2)
  const puntaje = Number(resenas.puntaje.replace(",", "."))
  // Las tres opiniones más cortas: se leen de un vistazo debajo de las fotos.
  const destacadas = [...resenas.resenas].filter((resena) => resena.text.trim()).sort((a, b) => a.text.length - b.text.length).slice(0, 3)

  return (
    <main className="bg-foam text-ink">
      <PageHero kicker="Nosotros" title="Nosotros">
        Un predio familiar, cuidado todos los días por el equipo del Lago.
      </PageHero>

      <div className="mx-auto max-w-[1600px] px-5 pb-20 md:px-8">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-8">
          <div data-revelar="grupo" className={cn("grid gap-3", chicas.length ? "grid-cols-[2fr_1fr] grid-rows-2" : "")}>
            {principal ? (
              <figure className={cn("relative overflow-hidden rounded-[1.4rem] shadow-[0_16px_40px_rgba(58,53,48,0.14)]", chicas.length ? "row-span-2 min-h-[20rem] md:min-h-[30rem]" : "aspect-[16/10]")}>
                <Foto src={principal.src} alt={principal.alt} sizes="(min-width: 1024px) 640px, 66vw" className="absolute inset-0 size-full object-cover" prioridad />
              </figure>
            ) : null}
            {chicas.map((foto) => (
              <figure key={foto.src} className="relative min-h-[9.5rem] overflow-hidden rounded-[1.4rem] shadow-[0_16px_40px_rgba(58,53,48,0.14)]">
                <Foto src={foto.src} alt={foto.alt} sizes="(min-width: 1024px) 320px, 33vw" className="absolute inset-0 size-full object-cover" />
              </figure>
            ))}
          </div>

          <section data-revelar aria-labelledby="equipo-titulo" className="rounded-[1.4rem] border-t-4 border-orange bg-white p-6 shadow-[0_16px_40px_rgba(58,53,48,0.10)] md:p-8">
            <h2 id="equipo-titulo" className="font-display text-3xl tracking-tight">
              {inicio.nosotrosTitulo}
            </h2>
            <p className="mt-4 leading-relaxed text-text-muted">{inicio.nosotrosTexto}</p>
            <p className="mt-3 leading-relaxed text-text-muted">Nuestro equipo te recibe en la puerta, te acompaña en cada actividad y cuida que el día salga como lo imaginaste.</p>
            <a href={mapUrl} target="_blank" rel="noreferrer" className="group mt-6 flex items-center gap-4 border-t border-ink/10 pt-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange">
              <span className="font-display text-5xl leading-none tracking-tight">{resenas.puntaje}</span>
              <span>
                <Stars value={puntaje} label={`${resenas.puntaje} de 5 estrellas`} />
                <span className="mt-1 block text-sm text-text-muted group-hover:text-ink group-hover:underline">{resenas.cantidad} opiniones en Google</span>
              </span>
            </a>
          </section>
        </div>

        {inicio.integrantes.length ? (
          <section data-revelar aria-labelledby="integrantes-titulo" className="mt-8 rounded-[1.4rem] bg-white p-6 shadow-[0_10px_28px_rgba(58,53,48,0.07)] md:p-8">
            <h2 id="integrantes-titulo" className="font-display text-2xl tracking-tight">
              Conocé al equipo
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 border-t border-ink/10 pt-6 sm:grid-cols-3 lg:grid-cols-4">
              {inicio.integrantes.map((persona, indice) => (
                <li key={`${persona.nombre}-${indice}`} className="flex flex-col text-center">
                  {persona.foto.src ? (
                    <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-foam">
                      <Foto src={persona.foto.src} alt={persona.foto.alt} sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw" className="absolute inset-0 size-full object-cover" />
                    </span>
                  ) : (
                    <span aria-hidden="true" className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-foam font-display text-2xl text-text-muted">
                      {iniciales(persona.nombre)}
                    </span>
                  )}
                  <p className="mt-3 font-bold">{persona.nombre}</p>
                  {persona.rol ? <p className="text-sm text-text-muted">{persona.rol}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {destacadas.length ? (
          <ul data-revelar="grupo" aria-label="Opiniones en Google" className="mt-8 grid gap-4 md:grid-cols-3">
            {destacadas.map((resena) => (
              <li key={resena.name} className="flex flex-col rounded-[1.2rem] bg-white p-5 shadow-[0_10px_28px_rgba(58,53,48,0.07)]">
                <Stars value={Number(resena.rating)} label={`${resena.rating} de 5 estrellas`} />
                <p className="mt-3 flex-1 leading-relaxed text-text-muted">«{resena.text}»</p>
                <p className="mt-4 text-sm font-bold">
                  {resena.name} <span className="font-semibold text-text-muted">· Google</span>
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </main>
  )
}
