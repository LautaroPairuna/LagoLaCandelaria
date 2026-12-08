/// El encabezado de cada página del sitio: un título contenido para que lo que importa
/// (las propuestas, las fotos, los datos) aparezca enseguida. Si el kicker repite el
/// título, no se muestra.
export function PageHero({
  kicker,
  title,
  children,
  aside,
}: {
  kicker: string
  title: React.ReactNode
  children?: React.ReactNode
  /// Algo que va a la derecha del título en pantallas grandes (un recuadro de ayuda).
  aside?: React.ReactNode
}) {
  const repetido = typeof title === "string" && kicker.trim().toLowerCase() === title.trim().toLowerCase()
  return (
    <section className="bg-cream text-ink">
      <div className="rise mx-auto max-w-[1600px] px-5 pt-24 pb-6 md:px-8 md:pt-28 md:pb-7">
        <div className={aside ? "flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-10" : undefined}>
          <div className="min-w-0">
            {repetido ? null : <p className="kicker">{kicker}</p>}
            <h1 className={`font-display max-w-3xl text-[clamp(1.9rem,3vw,2.6rem)] leading-[1] tracking-[-0.02em] ${repetido ? "" : "mt-3"}`}>{title}</h1>
            {children ? <div className="mt-3 max-w-2xl text-base leading-relaxed text-text-muted">{children}</div> : null}
          </div>
          {aside ? <div className="lg:shrink-0">{aside}</div> : null}
        </div>
      </div>
    </section>
  )
}
