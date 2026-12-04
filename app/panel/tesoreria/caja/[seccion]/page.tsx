import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { periodoDeCaja } from "@/app/panel/caja/periodo"
import { SelectorDePeriodo } from "@/components/panel/caja/partes"
import { CargarEnTesoreria } from "@/components/panel/tesoreria/cargar"
import { CuadroDeLugar, PestanasDeTesoreria, TablaDeMovimientos } from "@/components/panel/tesoreria/partes"
import { esSeccionDeCaja } from "@/lib/panel/libro-caja"
import { puedeVer } from "@/lib/panel/roles"
import { exigirPanel } from "@/lib/panel/sesion"
import { CLAVE_DE_CONCEPTOS, CLAVE_DE_SOCIOS, conceptosGuardados, efectoEn, resumenDeLugar, saldoInicialDe, sociosGuardados } from "@/lib/panel/tesoreria"
import { datosDeTesoreria, nombreDelMedio } from "@/lib/panel/tesoreria-datos"
import { hoyEnElPredio } from "@/lib/predio/fechas"
import { db } from "@/lib/prisma"

export const metadata: Metadata = { title: "Caja · Tesorería" }

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

/// Una caja: un cuadro por medio (efectivo y cada cuenta) y los movimientos del elegido.
export default async function CajaDeTesoreria({ params, searchParams }: PageProps<"/panel/tesoreria/caja/[seccion]">) {
  const sesion = await exigirPanel("tesoreria")
  const { seccion } = await params
  if (!esSeccionDeCaja(seccion)) notFound()
  const busqueda = await searchParams
  const hoy = hoyEnElPredio()
  const { desde, hasta } = periodoDeCaja(primero(busqueda.desde), primero(busqueda.hasta), hoy)
  const [{ cuentas, cajas, renglones }, conceptos, socios] = await Promise.all([
    datosDeTesoreria(hasta),
    db().contenido.findUnique({ where: { clave: CLAVE_DE_CONCEPTOS }, select: { valor: true } }),
    db().contenido.findUnique({ where: { clave: CLAVE_DE_SOCIOS }, select: { valor: true } }),
  ])
  const caja = cajas.find((item) => item.seccion === seccion)!

  // Los medios: el efectivo y las cuentas (las en pausa también, para ver su historia).
  const medios = [null, ...cuentas.map((cuenta) => cuenta.id)]
  const pedido = primero(busqueda.medio)
  const elegido = medios.find((medio) => String(medio ?? "efectivo") === pedido) ?? null
  const enlace = (medio: number | null) => `/panel/tesoreria/caja/${seccion}?${new URLSearchParams({ desde, hasta, medio: String(medio ?? "efectivo") })}`
  const lugar = { seccion, cuentaId: elegido }
  const delMedio = renglones.filter((renglon) => renglon.fecha >= desde && efectoEn({ ...renglon, anuladoEn: null }, lugar) !== 0)

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <Link href={`/panel/tesoreria?desde=${desde}&hasta=${hasta}`} className="text-sm font-semibold text-panel-tostado underline-offset-4 hover:underline">
        ‹ Volver a Cajas y bancos
      </Link>
      <h1 className="font-display mt-2 text-3xl tracking-tight md:text-4xl">{caja.nombre}</h1>
      <p className="mt-1 text-sm text-panel-muted">Tocá un cuadro para ver sus movimientos.</p>
      <PestanasDeTesoreria activa={null} desde={desde} hasta={hasta} />
      <SelectorDePeriodo ruta={`/panel/tesoreria/caja/${seccion}`} hoy={hoy} desde={desde} hasta={hasta} extras={pedido ? { medio: pedido } : {}} />

      <div className="mt-6">
        {caja.estado === "ACTIVA" ? (
          <CargarEnTesoreria
            seccion={seccion}
            hoy={hoy}
            cajas={cajas.filter((item) => item.estado === "ACTIVA").map((item) => ({ seccion: item.seccion, nombre: item.nombre }))}
            cuentas={cuentas.filter((cuenta) => cuenta.activa).map((cuenta) => ({ id: cuenta.id, nombre: cuenta.nombre }))}
            conceptos={conceptosGuardados(conceptos?.valor)}
            socios={sociosGuardados(socios?.valor).socios}
            conSocios={puedeVer(sesion.user.role, "tesoreria")}
          />
        ) : (
          <p className="rounded-3xl bg-white p-4 text-sm">
            Esta caja está {caja.estado === "PAUSA" ? "en pausa: no se puede cargar nada hasta que la actives" : "cerrada"}. Se activa en{" "}
            <Link href="/panel/tesoreria/configurar" className="font-semibold text-panel-tostado underline-offset-4 hover:underline">
              Tesorería → Configurar
            </Link>
            .
          </p>
        )}
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {medios.map((medio) => {
          const filtro = { seccion, cuentaId: medio }
          const cuenta = cuentas.find((item) => item.id === medio)
          return (
            <li key={medio ?? "efectivo"}>
              <CuadroDeLugar
                titulo={nombreDelMedio(cuentas, medio)}
                resumen={resumenDeLugar(renglones, filtro, desde, hasta, saldoInicialDe(filtro, cajas, cuentas))}
                href={enlace(medio)}
                elegido={medio === elegido}
                pausa={cuenta ? !cuenta.activa : false}
              />
            </li>
          )
        })}
      </ul>

      <h2 className="mt-8 text-sm font-bold tracking-wide text-panel-tostado uppercase">
        Movimientos · {nombreDelMedio(cuentas, elegido)} <span className="font-normal text-panel-muted normal-case">({delMedio.filter((renglon) => !renglon.anuladoEn).length})</span>
      </h2>
      <div className="mt-3">
        <TablaDeMovimientos renglones={delMedio} cuentas={cuentas} lugar={lugar} conCaja={false} />
      </div>
    </main>
  )
}
