"use client"

import { Plus, X } from "lucide-react"
import { useRef, useState, useTransition, type FormEvent } from "react"

import {
  activarCuenta,
  cambiarEstadoDeCaja,
  guardarConceptos,
  guardarCuenta,
  guardarSaldoInicialDeCaja,
  guardarSocios,
  usarParaCobrar,
} from "@/app/panel/tesoreria/acciones"
import { confirmar } from "@/components/panel/confirmador"
import { botonPrincipal, botonSuave, campo, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import type { ConceptosDeCaja, Socios } from "@/lib/panel/tesoreria"
import { pesos } from "@/lib/predio/tarifas"
import { cn } from "cn"

const tarjeta = "rounded-3xl bg-white p-5 md:p-6"
const titulo = "font-display text-2xl tracking-tight"
const etiqueta = "rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
const activa = "bg-[#e6f4ea] text-[#1c6b35]"
const enPausa = "bg-[#f1ede6] text-panel-muted"

// Pesos enteros: se aceptan puntos de miles; con coma (centavos) no es entero y lo rechaza el servidor.
const numero = (valor: FormDataEntryValue | null) => Number(String(valor ?? "").replace(/[\s.$]/g, "").replace(",", ".") || 0)

type CuentaVista = { id: number; nombre: string; tipo: "BANCO" | "BILLETERA"; alias: string; cbu: string; activa: boolean; paraCobrar: boolean; saldoInicial: number }

export function Cuentas({ cuentas }: { cuentas: CuentaVista[] }) {
  const [editando, setEditando] = useState<CuentaVista | "nueva" | null>(null)
  const [pendiente, iniciar] = useTransition()

  return (
    <section aria-labelledby="cuentas" className={tarjeta}>
      <header className="flex items-center justify-between gap-3">
        <h2 id="cuentas" className={titulo}>
          Bancos y cuentas
        </h2>
        <button type="button" className={botonSuave} onClick={() => setEditando("nueva")}>
          <Plus className="size-4" aria-hidden />
          Agregar cuenta
        </button>
      </header>
      <p className="mt-1 text-sm text-panel-muted">La marcada «Para cobrar» es donde entran los cobros por banco. Una cuenta en pausa no se usa para cobrar, pero su historial queda.</p>
      <ul className="mt-3 divide-y divide-panel-line">
        {cuentas.map((cuenta) => (
          <li key={cuenta.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{cuenta.nombre}</span>
              <span className="block text-xs text-panel-muted">
                {cuenta.tipo === "BANCO" ? "Banco" : "Billetera virtual"} · {cuenta.alias ? `Alias ${cuenta.alias}` : "sin alias cargado"}
              </span>
            </span>
            {cuenta.paraCobrar ? <span className={cn(etiqueta, "bg-panel-verde text-white")}>Para cobrar</span> : null}
            <span className={cn(etiqueta, cuenta.activa ? activa : enPausa)}>{cuenta.activa ? "Activa" : "En pausa"}</span>
            <span className="flex gap-2">
              <button type="button" className={botonSuave} disabled={pendiente} onClick={() => setEditando(cuenta)}>
                Editar
              </button>
              {cuenta.activa && !cuenta.paraCobrar ? (
                <button type="button" className={botonSuave} disabled={pendiente} onClick={() => iniciar(async () => void (await conAviso(() => usarParaCobrar(cuenta.id), `Listo: ahora se cobra en ${cuenta.nombre}.`)))}>
                  Usar para cobrar
                </button>
              ) : null}
              <button
                type="button"
                className={botonSuave}
                disabled={pendiente}
                onClick={() => iniciar(async () => void (await conAviso(() => activarCuenta(cuenta.id, !cuenta.activa), cuenta.activa ? "Listo, la cuenta quedó en pausa." : "Listo, la cuenta está activa.")))}
              >
                {cuenta.activa ? "Poner en pausa" : "Activar"}
              </button>
            </span>
          </li>
        ))}
      </ul>
      {editando ? <EditarCuenta key={editando === "nueva" ? "nueva" : editando.id} cuenta={editando === "nueva" ? null : editando} onCerrar={() => setEditando(null)} /> : null}
    </section>
  )
}

function EditarCuenta({ cuenta, onCerrar }: { cuenta: CuentaVista | null; onCerrar: () => void }) {
  const [pendiente, iniciar] = useTransition()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const valores = {
      nombre: String(datos.get("nombre")),
      tipo: String(datos.get("tipo")) as "BANCO" | "BILLETERA",
      alias: String(datos.get("alias")),
      cbu: String(datos.get("cbu")),
      saldoInicial: numero(datos.get("saldoInicial")),
    }
    iniciar(async () => {
      const resultado = await conAviso(() => guardarCuenta(cuenta?.id ?? null, valores), "Listo, se guardó la cuenta.")
      if (resultado.ok) onCerrar()
    })
  }

  return (
    <Ventana abierta onCerrar={onCerrar} titulo={cuenta ? cuenta.nombre : "Agregar una cuenta"} descripcion="El saldo inicial es lo que tenía la cuenta al empezar a usar la tesorería.">
      <form onSubmit={enviar} className="space-y-4">
        <label className="block text-sm font-semibold">
          Nombre
          <input name="nombre" required maxLength={60} defaultValue={cuenta?.nombre} placeholder="Banco Provincia" autoComplete="off" className={campo} />
        </label>
        <label className="block text-sm font-semibold">
          Tipo
          <select name="tipo" defaultValue={cuenta?.tipo ?? "BANCO"} className={campo}>
            <option value="BANCO">Banco</option>
            <option value="BILLETERA">Billetera virtual</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Alias
            <input name="alias" maxLength={60} defaultValue={cuenta?.alias} autoComplete="off" className={campo} />
          </label>
          <label className="block text-sm font-semibold">
            CBU / CVU
            <input name="cbu" inputMode="numeric" maxLength={22} defaultValue={cuenta?.cbu} autoComplete="off" className={campo} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Saldo inicial
          <input name="saldoInicial" inputMode="numeric" defaultValue={cuenta?.saldoInicial ?? 0} autoComplete="off" className={campo} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className={botonSuave} onClick={onCerrar}>
            Volver
          </button>
          <button type="submit" className={botonPrincipal} disabled={pendiente}>
            Guardar
          </button>
        </div>
      </form>
    </Ventana>
  )
}

type CajaVista = { seccion: string; nombre: string; estado: "ACTIVA" | "PAUSA" | "CERRADA"; saldoInicial: number; efectivo: number }

const nombreDeEstado = { ACTIVA: "Activa", PAUSA: "En pausa", CERRADA: "Cerrada" } as const

export function Cajas({ cajas }: { cajas: CajaVista[] }) {
  const [pendiente, iniciar] = useTransition()
  const cambiar = (caja: CajaVista, estado: CajaVista["estado"], aviso: string) => iniciar(async () => void (await conAviso(() => cambiarEstadoDeCaja(caja.seccion, estado), aviso)))

  return (
    <section aria-labelledby="cajas" className={tarjeta}>
      <h2 id="cajas" className={titulo}>
        Cajas
      </h2>
      <p className="mt-1 text-sm text-panel-muted">Pausar: no se puede cargar nada, pero se ve. Cerrar: solo con el efectivo en cero; su historial queda guardado.</p>
      <ul className="mt-3 divide-y divide-panel-line">
        {cajas.map((caja) => (
          <li key={caja.seccion} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{caja.nombre}</span>
              <span className="block text-xs text-panel-muted tabular-nums">Efectivo hoy: {pesos(caja.efectivo)}</span>
            </span>
            <span className={cn(etiqueta, caja.estado === "ACTIVA" ? activa : enPausa)}>{nombreDeEstado[caja.estado]}</span>
            <span className="flex gap-2">
              <SaldoInicial caja={caja} />
              {caja.estado === "ACTIVA" ? (
                <>
                  <button type="button" className={botonSuave} disabled={pendiente} onClick={() => cambiar(caja, "PAUSA", "Listo, la caja quedó en pausa.")}>
                    Pausar
                  </button>
                  {caja.seccion !== "predio" ? (
                    <button
                      type="button"
                      className={botonSuave}
                      disabled={pendiente}
                      onClick={async () => {
                        if (await confirmar(`¿Cerrar la ${caja.nombre}? Deja de usarse; su historial queda guardado.`, { aceptar: "Cerrar caja", peligro: true })) cambiar(caja, "CERRADA", "Listo, la caja quedó cerrada.")
                      }}
                    >
                      Cerrar
                    </button>
                  ) : null}
                </>
              ) : (
                <button type="button" className={botonSuave} disabled={pendiente} onClick={() => cambiar(caja, "ACTIVA", "Listo, la caja está activa.")}>
                  {caja.estado === "PAUSA" ? "Activar" : "Reabrir"}
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SaldoInicial({ caja }: { caja: CajaVista }) {
  const [abierta, setAbierta] = useState(false)
  const [pendiente, iniciar] = useTransition()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const monto = numero(new FormData(evento.currentTarget).get("saldoInicial"))
    iniciar(async () => {
      const resultado = await conAviso(() => guardarSaldoInicialDeCaja(caja.seccion, monto), "Listo, se guardó el efectivo inicial.")
      if (resultado.ok) setAbierta(false)
    })
  }

  return (
    <>
      <button type="button" className={botonSuave} onClick={() => setAbierta(true)}>
        Inicial: {pesos(caja.saldoInicial)}
      </button>
      {abierta ? (
        <Ventana abierta onCerrar={() => setAbierta(false)} titulo={`Efectivo inicial · ${caja.nombre}`} descripcion="Lo que había en la caja al empezar a usar la tesorería.">
          <form onSubmit={enviar} className="space-y-4">
            <label className="block text-sm font-semibold">
              Efectivo inicial
              <input name="saldoInicial" inputMode="numeric" defaultValue={caja.saldoInicial} autoComplete="off" className={campo} />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" className={botonSuave} onClick={() => setAbierta(false)}>
                Volver
              </button>
              <button type="submit" className={botonPrincipal} disabled={pendiente}>
                Guardar
              </button>
            </div>
          </form>
        </Ventana>
      ) : null}
    </>
  )
}

/// Guarda de a un cambio, con la versión que vio el panel, y vuelve atrás si falla.
function useListaGuardada<T>(inicial: T, version: string | null, guardarEnBase: (valor: T, version: string | null) => ReturnType<typeof guardarConceptos>) {
  const [valor, setValor] = useState(inicial)
  const [guardando, setGuardando] = useState(false)
  const ocupado = useRef(false)
  const versionVista = useRef(version)

  async function guardar(siguiente: T, aviso: string) {
    if (ocupado.current) return false
    ocupado.current = true
    setGuardando(true)
    const anterior = valor
    setValor(siguiente)
    const resultado = await conAviso(() => guardarEnBase(siguiente, versionVista.current), aviso)
    if (resultado.ok) versionVista.current = resultado.version
    else setValor(anterior)
    ocupado.current = false
    setGuardando(false)
    return resultado.ok
  }

  return { valor, guardando, guardar }
}

function Agregar({ etiqueta: texto, onAgregar }: { etiqueta: string; onAgregar: (nombre: string) => Promise<boolean> }) {
  const [nombre, setNombre] = useState("")
  return (
    <form
      className="flex gap-2"
      onSubmit={async (evento) => {
        evento.preventDefault()
        if (nombre.trim() && (await onAgregar(nombre.trim()))) setNombre("")
      }}
    >
      <input value={nombre} onChange={(evento) => setNombre(evento.target.value)} maxLength={40} placeholder={texto} aria-label={texto} className={cn(campo, "mt-0 h-10")} />
      <button type="submit" className={botonSuave}>
        <Plus className="size-4" aria-hidden />
        Agregar
      </button>
    </form>
  )
}

export function Conceptos({ inicial, version }: { inicial: ConceptosDeCaja; version: string | null }) {
  const { valor, guardando, guardar } = useListaGuardada(inicial, version, guardarConceptos)

  const conRubros = (lado: "ingresos" | "egresos", rubros: ConceptosDeCaja["ingresos"]) => ({ ...valor, [lado]: rubros })

  return (
    <section aria-labelledby="conceptos" className={cn(tarjeta, "xl:col-span-2")}>
      <h2 id="conceptos" className={titulo}>
        Conceptos de caja
      </h2>
      <p className="mt-1 text-sm text-panel-muted">Los rubros y conceptos que aparecen al cargar un ingreso o un egreso. Tocá la ✕ para sacar uno: lo ya cargado no cambia.</p>
      <fieldset disabled={guardando} className="mt-4 grid gap-6 lg:grid-cols-2">
        {(["ingresos", "egresos"] as const).map((lado) => (
          <div key={lado}>
            <h3 className="text-sm font-bold tracking-wide text-panel-tostado uppercase">{lado === "ingresos" ? "Ingresos" : "Egresos"}</h3>
            <ul className="mt-2 space-y-3">
              {valor[lado].map((rubro, indice) => (
                <li key={rubro.nombre} className="rounded-2xl border border-panel-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{rubro.nombre}</span>
                    <button
                      type="button"
                      aria-label={`Sacar el rubro ${rubro.nombre}`}
                      className="grid size-8 place-items-center rounded-full text-panel-muted hover:bg-panel"
                      onClick={async () => {
                        if (await confirmar(`¿Sacar el rubro «${rubro.nombre}» con sus conceptos? Lo ya cargado no cambia.`, { aceptar: "Sacar", peligro: true }))
                          await guardar(conRubros(lado, valor[lado].filter((_, i) => i !== indice)), `Listo, se sacó «${rubro.nombre}».`)
                      }}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {rubro.conceptos.map((concepto) => (
                      <li key={concepto} className="inline-flex items-center gap-1 rounded-full bg-panel px-3 py-1 text-sm">
                        {concepto}
                        <button
                          type="button"
                          aria-label={`Sacar ${concepto}`}
                          className="text-panel-muted hover:text-[#b3261e]"
                          onClick={() => guardar(conRubros(lado, valor[lado].map((item, i) => (i === indice ? { ...item, conceptos: item.conceptos.filter((c) => c !== concepto) } : item))), `Listo, se sacó «${concepto}».`)}
                        >
                          <X className="size-3.5" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2">
                    <Agregar
                      etiqueta={`Concepto nuevo en ${rubro.nombre}`}
                      onAgregar={(nombre) => guardar(conRubros(lado, valor[lado].map((item, i) => (i === indice ? { ...item, conceptos: [...item.conceptos, nombre] } : item))), `Listo, se sumó «${nombre}».`)}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <Agregar etiqueta={`Rubro nuevo de ${lado}`} onAgregar={(nombre) => guardar(conRubros(lado, [...valor[lado], { nombre, conceptos: ["Varios"] }]), `Listo, se sumó el rubro «${nombre}».`)} />
            </div>
          </div>
        ))}
      </fieldset>
    </section>
  )
}

export function ListaDeSocios({ inicial, version }: { inicial: Socios; version: string | null }) {
  const { valor, guardando, guardar } = useListaGuardada(inicial, version, guardarSocios)

  return (
    <section aria-labelledby="socios" className={tarjeta}>
      <h2 id="socios" className={titulo}>
        Socios
      </h2>
      <p className="mt-1 text-sm text-panel-muted">Los retiros y aportes no son ingresos ni egresos del Lago: van a la cuenta personal de cada socio.</p>
      <fieldset disabled={guardando}>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {valor.socios.map((socio) => (
            <li key={socio} className="inline-flex items-center gap-1 rounded-full bg-panel px-3 py-1 text-sm">
              {socio}
              <button
                type="button"
                aria-label={`Sacar a ${socio}`}
                className="text-panel-muted hover:text-[#b3261e]"
                onClick={async () => {
                  if (await confirmar(`¿Sacar a ${socio} de la lista? Sus movimientos ya cargados quedan.`, { aceptar: "Sacar", peligro: true }))
                    await guardar({ socios: valor.socios.filter((item) => item !== socio) }, `Listo, se sacó a ${socio}.`)
                }}
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3">
          <Agregar etiqueta="Nombre del socio" onAgregar={(nombre) => guardar({ socios: [...valor.socios, nombre] }, `Listo, se sumó a ${nombre}.`)} />
        </div>
      </fieldset>
    </section>
  )
}
