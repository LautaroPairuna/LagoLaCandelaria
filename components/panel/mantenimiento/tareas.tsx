"use client"

import { Plus } from "lucide-react"
import { useState, useTransition, type FormEvent, type TransitionStartFunction } from "react"

import { avanzarTarea, borrarTarea, guardarTarea } from "@/app/panel/mantenimiento/acciones"
import { confirmar } from "@/components/panel/confirmador"
import { botonPrincipal, botonSuave, campo, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import { nombreDeEstado, nombreDePrioridad, PRIORIDADES, type EstadoDeTarea, type Prioridad } from "@/lib/panel/mantenimiento"
import { cn } from "cn"

export type TareaVista = { id: number; tarea: string; lugar: string; prioridad: Prioridad; aCargo: string; estado: EstadoDeTarea }

const colorDePrioridad: Record<Prioridad, string> = { ALTA: "bg-[#fdecea] text-[#b3261e]", MEDIA: "bg-panel-claro text-panel-tostado", BAJA: "bg-panel text-panel-muted" }
const colorDeEstado: Record<EstadoDeTarea, string> = {
  PENDIENTE: "bg-panel-naranja text-white",
  EN_CURSO: "border border-panel-naranja bg-white text-panel-tostado",
  HECHO: "bg-panel text-panel-muted",
}

export function Tareas({ tareas }: { tareas: TareaVista[] }) {
  const [editando, setEditando] = useState<TareaVista | "nueva" | null>(null)
  const [pendiente, iniciar] = useTransition()

  return (
    <section aria-labelledby="tareas" className="rounded-3xl bg-white p-5 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tareas" className="font-display text-2xl tracking-tight">
          Tareas
        </h2>
        <button type="button" className={botonPrincipal} onClick={() => setEditando("nueva")}>
          <Plus className="size-4" aria-hidden />
          Agregar tarea
        </button>
      </header>

      {tareas.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-panel px-4 py-6 text-center text-sm text-panel-muted">No hay tareas cargadas. Sumá la primera con «Agregar tarea».</p>
      ) : (
        <>
          {/* On small screens each task is a card; from md up, a table. */}
          <ul className="mt-4 divide-y divide-panel-line md:hidden">
            {tareas.map((tarea) => (
              <li key={tarea.id} className={cn("py-3", tarea.estado === "HECHO" && "text-panel-muted")}>
                <button type="button" className="text-left font-semibold underline-offset-4 hover:underline" onClick={() => setEditando(tarea)}>
                  {tarea.tarea}
                </button>
                {tarea.lugar || tarea.aCargo ? <p className="mt-0.5 text-sm text-panel-muted">{[tarea.lugar, tarea.aCargo].filter(Boolean).join(" · ")}</p> : null}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", colorDePrioridad[tarea.prioridad])}>Prioridad {nombreDePrioridad[tarea.prioridad].toLowerCase()}</span>
                  <BotonDeEstado tarea={tarea} pendiente={pendiente} iniciar={iniciar} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="border-b border-panel-line text-left text-xs font-bold text-panel-muted">
                  <th scope="col" className="py-2 pr-3">Tarea</th>
                  <th scope="col" className="py-2 pr-3">Dónde</th>
                  <th scope="col" className="py-2 pr-3">Prioridad</th>
                  <th scope="col" className="py-2 pr-3">A cargo</th>
                  <th scope="col" className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-panel-line">
                {tareas.map((tarea) => (
                  <tr key={tarea.id} className={cn(tarea.estado === "HECHO" && "text-panel-muted")}>
                    <th scope="row" className="py-3 pr-3 text-left font-semibold">
                      <button type="button" className="text-left underline-offset-4 hover:underline" onClick={() => setEditando(tarea)}>
                        {tarea.tarea}
                      </button>
                    </th>
                    <td className="py-3 pr-3">{tarea.lugar || "—"}</td>
                    <td className="py-3 pr-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", colorDePrioridad[tarea.prioridad])}>{nombreDePrioridad[tarea.prioridad]}</span>
                    </td>
                    <td className="py-3 pr-3">{tarea.aCargo || "—"}</td>
                    <td className="py-3">
                      <BotonDeEstado tarea={tarea} pendiente={pendiente} iniciar={iniciar} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {editando ? <EditarTarea key={editando === "nueva" ? "nueva" : editando.id} tarea={editando === "nueva" ? null : editando} onCerrar={() => setEditando(null)} /> : null}
    </section>
  )
}

function BotonDeEstado({ tarea, pendiente, iniciar }: { tarea: TareaVista; pendiente: boolean; iniciar: TransitionStartFunction }) {
  return (
    <button
      type="button"
      disabled={pendiente}
      aria-label={`${nombreDeEstado[tarea.estado]}. Tocá para pasarla al estado siguiente`}
      className={cn("rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap disabled:opacity-60", colorDeEstado[tarea.estado])}
      onClick={() => iniciar(async () => void (await conAviso(() => avanzarTarea(tarea.id), `Listo, «${tarea.tarea}» cambió de estado.`)))}
    >
      {nombreDeEstado[tarea.estado]}
    </button>
  )
}

function EditarTarea({ tarea, onCerrar }: { tarea: TareaVista | null; onCerrar: () => void }) {
  const [pendiente, iniciar] = useTransition()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const valores = { tarea: String(datos.get("tarea")), lugar: String(datos.get("lugar")), aCargo: String(datos.get("aCargo")), prioridad: String(datos.get("prioridad")) as Prioridad }
    iniciar(async () => {
      const resultado = await conAviso(() => guardarTarea(tarea?.id ?? null, valores), tarea ? "Listo, se guardó la tarea." : "Listo, se sumó la tarea.")
      if (resultado.ok) onCerrar()
    })
  }

  async function borrar() {
    if (!tarea || !(await confirmar(`¿Borrar la tarea «${tarea.tarea}»?`, { aceptar: "Borrar tarea", peligro: true }))) return
    iniciar(async () => {
      const resultado = await conAviso(() => borrarTarea(tarea.id), "Listo, se borró la tarea.")
      if (resultado.ok) onCerrar()
    })
  }

  return (
    <Ventana abierta onCerrar={onCerrar} titulo={tarea ? "Tarea" : "Agregar tarea"}>
      <form onSubmit={enviar} className="space-y-4">
        <label className="block text-sm font-semibold">
          Qué hay que hacer
          <input name="tarea" required minLength={3} maxLength={160} defaultValue={tarea?.tarea} autoComplete="off" className={campo} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Dónde
            <input name="lugar" maxLength={60} defaultValue={tarea?.lugar} placeholder="Pileta, bungalows…" autoComplete="off" className={campo} />
          </label>
          <label className="block text-sm font-semibold">
            A cargo
            <input name="aCargo" maxLength={80} defaultValue={tarea?.aCargo} autoComplete="off" className={campo} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Prioridad
          <select name="prioridad" defaultValue={tarea?.prioridad ?? "MEDIA"} className={campo}>
            {PRIORIDADES.map((prioridad) => (
              <option key={prioridad} value={prioridad}>
                {nombreDePrioridad[prioridad]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {tarea ? (
            <button type="button" disabled={pendiente} className={cn(botonSuave, "text-[#b3261e]")} onClick={borrar}>
              Borrar
            </button>
          ) : (
            <span />
          )}
          <button type="submit" disabled={pendiente} className={botonPrincipal}>
            {pendiente ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
    </Ventana>
  )
}
