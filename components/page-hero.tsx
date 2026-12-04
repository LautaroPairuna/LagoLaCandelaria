/// El encabezado de cada página del sitio: un título contenido para que lo que importa
/// (las propuestas, las fotos, los datos) aparezca enseguida. Si el kicker repite el
/// título, no se muestra.
export function PageHero({
  kicker,
  title,
  children,
}: {
  kicker: string
  title: React.ReactNode
  children?: React.ReactNode
}) {
  const repetido = typeof title === "string" && kicker.trim().toLowerCase() === title.trim().toLowerCase()
  return (
    <section className="bg-cream text-ink">
      <div className="rise mx-auto max-w-[1280px] px-5 pt-28 pb-8 md:px-8 md:pt-32 md:pb-10">
        {repetido ? null : <p className="kicker">{kicker}</p>}
        <h1 className={`font-display max-w-3xl text-[clamp(2.2rem,4vw,3.4rem)] leading-[1] tracking-[-0.02em] ${repetido ? "" : "mt-3"}`}>{title}</h1>
        {children ? <div className="mt-4 max-w-2xl text-lg leading-relaxed text-text-muted">{children}</div> : null}
      </div>
    </section>
  )
}
