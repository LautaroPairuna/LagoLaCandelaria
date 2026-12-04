"use client"

import { Plus } from "lucide-react"
import { useState, useTransition, type FormEvent } from "react"

import { borrarVencimiento, guardarVencimiento } from "@/app/panel/mantenimiento/acciones"
import { confirmar } from "@/components/panel/confirmador"
import { botonPrincipal, botonSuave, campo, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import { estadoDeVencimiento } from "@/lib/panel/mantenimiento"
import { cn } from "cn"

type VencimientoVista = { id: number; nombre: string; vence: string }

const fecha = (iso: string) => iso.split("-").reverse().join("/")

export function Vencimientos({ vencimientos, hoy }: { vencimientos: VencimientoVista[]; hoy: string }) {
  const [editando, setEditando] = useState<VencimientoVista | "nuevo" | null>(null)

  return (
    <section aria-labelledby="vencimientos" className="rounded-3xl bg-white p-5 md:p-6">
      <header className="flex items-center justify-between gap-3">
        <h2 id="vencimientos" className="font-display text-2xl tracking-tight">
          Vencimientos
        </h2>
        <button type="button" className={botonSuave} onClick={() => setEditando("nuevo")} aria-label="Agregar vencimiento">
          <Plus className="size-4" aria-hidden />
          Agregar
        </button>
      </header>
      {vencimientos.length === 0 ? (
        <p className="mt-4 text-sm text-panel-muted">Cargá lo que hay que renovar (análisis del agua, matafuegos, seguros) y te avisamos antes de que venza.</p>
      ) : (
        <ul className="mt-3 divide-y divide-panel-line">
          {vencimientos.map((vencimiento) => {
            const estado = estadoDeVencimiento(vencimiento.vence, hoy)
            return (
              <li key={vencimiento.id}>
                <button type="button" onClick={() => setEditando(vencimiento)} className="flex w-full items-center gap-3 py-3 text-left text-sm hover:bg-panel/60">
                  <span className="min-w-0 flex-1 font-semibold">{vencimiento.nombre}</span>
                  <span className="text-panel-muted tabular-nums">{fecha(vencimiento.vence)}</span>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap", estado.aviso ? "bg-[#fdecea] text-[#b3261e]" : "bg-[#e6f4ea] text-[#1c6b35]")}>{estado.texto}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {editando ? <EditarVencimiento key={editando === "nuevo" ? "nuevo" : editando.id} vencimiento={editando === "nuevo" ? null : editando} onCerrar={() => setEditando(null)} /> : null}
    </section>
  )
}

function EditarVencimiento({ vencimiento, onCerrar }: { vencimiento: VencimientoVista | null; onCerrar: () => void }) {
  const [pendiente, iniciar] = useTransition()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const valores = { nombre: String(datos.get("nombre")), vence: String(datos.get("vence")) }
    iniciar(async () => {
      const resultado = await conAviso(() => guardarVencimiento(vencimiento?.id ?? null, valores), "Listo, se guardó el vencimiento.")
      if (resultado.ok) onCerrar()
    })
  }

  async function borrar() {
    if (!vencimiento || !(await confirmar(`¿Borrar «${vencimiento.nombre}»?`, { aceptar: "Borrar", peligro: true }))) return
    iniciar(async () => {
      const resultado = await conAviso(() => borrarVencimiento(vencimiento.id), "Listo, se borró el vencimiento.")
      if (resultado.ok) onCerrar()
    })
  }

  return (
    <Ventana abierta onCerrar={onCerrar} titulo={vencimiento ? "Vencimiento" : "Agregar vencimiento"} descripcion="Desde 30 días antes aparece el aviso en Hoy.">
      <form onSubmit={enviar} className="space-y-4">
        <label className="block text-sm font-semibold">
          Qué vence
          <input name="nombre" required minLength={3} maxLength={120} defaultValue={vencimiento?.nombre} placeholder="Análisis del agua de la pileta" autoComplete="off" className={campo} />
        </label>
        <label className="block text-sm font-semibold">
          Vence el
          <input name="vence" type="date" required defaultValue={vencimiento?.vence} className={campo} />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {vencimiento ? (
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
