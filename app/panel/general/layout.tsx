import { PestanasGeneral } from "@/components/panel/pestanas-general"
import { exigirPanel } from "@/lib/panel/sesion"

export default async function GeneralLayout({ children }: LayoutProps<"/panel/general">) {
  await exigirPanel("general")
  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">General</h1>
      <p className="mt-1 text-sm text-panel-muted">Todo el predio en un lugar: números, equipo y precios.</p>
      <PestanasGeneral />
      <div className="mt-5">{children}</div>
    </main>
  )
}
