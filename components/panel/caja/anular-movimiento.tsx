"use client"

import { Ban } from "lucide-react"
import { useRef, useState, useTransition } from "react"

import { anularMovimiento } from "@/app/panel/caja/acciones"
import { conAviso } from "@/lib/avisos"

/// Anula un movimiento con un motivo. No se borra: queda tachado, con quién y por qué.
export function AnularMovimiento({ id, descripcion }: { id: number; descripcion: string }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [motivo, setMotivo] = useState("")
  const [pendiente, iniciar] = useTransition()

  return (
    <>
      <button
        type="button"
        disabled={pendiente}
        aria-label={`Anular ${descripcion}`}
        title="Anular este movimiento"
        className="grid size-9 place-items-center rounded-full text-panel-muted hover:bg-[#fde9e7] hover:text-[#c62828] disabled:opacity-50"
        onClick={() => dialogo.current?.showModal()}
      >
        <Ban className="size-4" aria-hidden />
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={`anular-${id}`}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-left text-panel-ink backdrop:bg-black/50"
      >
        <form
          className="p-5"
          onSubmit={(evento) => {
            evento.preventDefault()
            iniciar(async () => {
              const resultado = await conAviso(() => anularMovimiento({ id, motivo }), "Listo, el movimiento quedó anulado.")
              if (resultado?.ok) {
                setMotivo("")
                dialogo.current?.close()
              }
            })
          }}
        >
          <h2 id={`anular-${id}`} className="font-display text-2xl tracking-tight">
            Anular movimiento
          </h2>
          <p className="mt-2 text-sm text-panel-muted">{descripcion}</p>
          <label className="mt-4 block text-sm font-semibold">
            ¿Por qué lo anulás?
            <textarea
              required
              minLength={3}
              maxLength={160}
              rows={2}
              value={motivo}
              onChange={(evento) => setMotivo(evento.target.value)}
              className="mt-1 block w-full rounded-2xl border border-panel-line px-3 py-2 text-base font-normal"
            />
          </label>
          <p className="mt-2 text-xs text-panel-muted">El movimiento no se borra: queda tachado, con tu nombre, la hora y el motivo.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dialogo.current?.close()} className="h-11 rounded-full border border-panel-line px-5 text-sm font-semibold hover:border-panel-muted">
              Volver
            </button>
            <button type="submit" disabled={pendiente} className="h-11 rounded-full bg-[#c62828] px-5 text-sm font-bold text-white hover:bg-[#a32020] disabled:opacity-50">
              Anular
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
