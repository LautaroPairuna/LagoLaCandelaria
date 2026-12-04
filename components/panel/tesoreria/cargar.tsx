"use client"

import { useState, useTransition, type FormEvent } from "react"

import { registrarMovimiento } from "@/app/panel/tesoreria/acciones"
import { botonPrincipal, botonSuave, campo, Ventana } from "@/components/panel/usuarios/partes"
import { conAviso } from "@/lib/avisos"
import { nombreDeTipo, type ConceptosDeCaja, type TipoDeMovimiento } from "@/lib/panel/tesoreria"
import { pesos } from "@/lib/predio/tarifas"

type Lugar = { seccion: string; nombre: string }
type Cuenta = { id: number; nombre: string }

type Props = {
  seccion: string
  hoy: string
  cajas: Lugar[]
  cuentas: Cuenta[]
  conceptos: ConceptosDeCaja
  socios: string[]
  conSocios: boolean
}

const iconos: Record<TipoDeMovimiento, string> = { INGRESO: "+", EGRESO: "−", TRANSFERENCIA: "⇄", RETIRO_SOCIO: "↗", APORTE_SOCIO: "↙" }

const ayuda: Partial<Record<TipoDeMovimiento, string>> = {
  TRANSFERENCIA: "Es un pase entre cajas o cuentas: no cuenta como egreso ni cambia el resultado.",
  RETIRO_SOCIO: "Sale de la caja y se anota en la cuenta personal del socio. No es un egreso del Lago.",
  APORTE_SOCIO: "Entra a la caja y se anota a favor del socio en su cuenta personal. No es un ingreso del Lago.",
}

/// Los botones de carga de una caja. Retiro y aporte de socio, solo para Dirección y Tesorería.
export function CargarEnTesoreria(props: Props) {
  const [tipo, setTipo] = useState<TipoDeMovimiento | null>(null)
  const tipos: TipoDeMovimiento[] = ["INGRESO", "EGRESO", "TRANSFERENCIA", ...(props.conSocios ? (["RETIRO_SOCIO", "APORTE_SOCIO"] as const) : [])]
  return (
    <div className="flex flex-wrap gap-2">
      {tipos.map((item) => (
        <button key={item} type="button" className={botonSuave} onClick={() => setTipo(item)}>
          <span aria-hidden>{iconos[item]}</span>
          {nombreDeTipo[item]}
        </button>
      ))}
      {tipo ? <Formulario key={tipo} tipo={tipo} {...props} onCerrar={() => setTipo(null)} /> : null}
    </div>
  )
}

// Un lugar en un <select>: "seccion|cuentaId" (cuentaId vacío = efectivo).
const valorDe = (seccion: string, cuentaId: number | null) => `${seccion}|${cuentaId ?? ""}`
function leerLugar(valor: string) {
  const [seccion, cuenta] = valor.split("|")
  return { seccion, cuentaId: cuenta ? Number(cuenta) : null }
}

function Formulario({ tipo, seccion, hoy, cajas, cuentas, conceptos, socios, onCerrar }: Props & { tipo: TipoDeMovimiento; onCerrar: () => void }) {
  const [pendiente, iniciar] = useTransition()
  const rubros = tipo === "INGRESO" ? conceptos.ingresos : tipo === "EGRESO" ? conceptos.egresos : []
  const [rubro, setRubro] = useState(rubros[0]?.nombre ?? "")
  const conceptosDelRubro = rubros.find((item) => item.nombre === rubro)?.conceptos ?? []
  const [importe, setImporte] = useState("")
  const monto = Number(importe.replace(/[\s.$]/g, "").replace(",", ".")) || 0
  const nombreDeCaja = cajas.find((caja) => caja.seccion === seccion)?.nombre ?? seccion

  // En una transferencia, "Sale de" y "Entra a" pueden ser cualquier caja activa y medio.
  const lugares = cajas.flatMap((caja) => [
    { valor: valorDe(caja.seccion, null), nombre: `${caja.nombre} · Efectivo` },
    ...cuentas.map((cuenta) => ({ valor: valorDe(caja.seccion, cuenta.id), nombre: `${caja.nombre} · ${cuenta.nombre}` })),
  ])

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const datos = new FormData(evento.currentTarget)
    const texto = (nombre: string) => (datos.get(nombre) === null ? null : String(datos.get(nombre)))
    const origen = tipo === "TRANSFERENCIA" ? leerLugar(String(datos.get("de"))) : { seccion, cuentaId: datos.get("medio") ? Number(datos.get("medio")) : null }
    const destino = tipo === "TRANSFERENCIA" ? leerLugar(String(datos.get("a"))) : null
    const pedido = {
      tipo,
      seccion: origen.seccion,
      cuentaId: origen.cuentaId,
      destinoSeccion: destino?.seccion ?? null,
      destinoCuentaId: destino?.cuentaId ?? null,
      rubro: texto("rubro"),
      concepto: texto("concepto"),
      proveedor: texto("proveedor"),
      socio: texto("socio"),
      detalle: String(datos.get("detalle") ?? ""),
      monto,
      fecha: String(datos.get("fecha")),
    }
    iniciar(async () => {
      const resultado = await conAviso(() => registrarMovimiento(pedido), `${nombreDeTipo[tipo]} guardado · ${pesos(monto)}`)
      if (resultado.ok) onCerrar()
    })
  }

  return (
    <Ventana abierta onCerrar={onCerrar} titulo={nombreDeTipo[tipo]} descripcion={ayuda[tipo] ?? `Caja: ${nombreDeCaja}`}>
      <form onSubmit={enviar} className="space-y-4">
        {rubros.length ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Rubro
              <select name="rubro" value={rubro} onChange={(evento) => setRubro(evento.target.value)} className={campo}>
                {rubros.map((item) => (
                  <option key={item.nombre}>{item.nombre}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Concepto
              <select key={rubro} name="concepto" className={campo}>
                {conceptosDelRubro.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
        {tipo === "EGRESO" ? (
          <label className="block text-sm font-semibold">
            Proveedor (opcional)
            <input name="proveedor" maxLength={80} autoComplete="off" className={campo} />
          </label>
        ) : null}
        {tipo === "RETIRO_SOCIO" || tipo === "APORTE_SOCIO" ? (
          <label className="block text-sm font-semibold">
            Socio
            <select name="socio" required className={campo}>
              {socios.map((socio) => (
                <option key={socio}>{socio}</option>
              ))}
            </select>
          </label>
        ) : null}
        {tipo === "TRANSFERENCIA" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Sale de
              <select name="de" defaultValue={valorDe(seccion, null)} className={campo}>
                {lugares.map((lugar) => (
                  <option key={lugar.valor} value={lugar.valor}>
                    {lugar.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Entra a
              <select name="a" defaultValue={lugares.find((lugar) => lugar.valor !== valorDe(seccion, null))?.valor} className={campo}>
                {lugares.map((lugar) => (
                  <option key={lugar.valor} value={lugar.valor}>
                    {lugar.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <label className="block text-sm font-semibold">
            Medio
            <select name="medio" className={campo}>
              <option value="">Efectivo</option>
              {cuentas.map((cuenta) => (
                <option key={cuenta.id} value={cuenta.id}>
                  {cuenta.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Importe
            <input inputMode="numeric" required value={importe} onChange={(evento) => setImporte(evento.target.value)} autoComplete="off" className={campo} />
          </label>
          <label className="block text-sm font-semibold">
            Fecha
            <input name="fecha" type="date" required defaultValue={hoy} max={hoy} className={campo} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Detalle
          <input name="detalle" maxLength={160} autoComplete="off" placeholder="Edesur noviembre, Adelanto a Lucas…" className={campo} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className={botonSuave} onClick={onCerrar}>
            Cancelar
          </button>
          <button type="submit" className={botonPrincipal} disabled={pendiente}>
            Guardar {nombreDeTipo[tipo].toLowerCase()}
          </button>
        </div>
      </form>
    </Ventana>
  )
}
