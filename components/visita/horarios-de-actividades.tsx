import { horariosParaLaWeb, textoDeDias, textoDeHorario, type Programacion } from "@/lib/contenido/programacion"

/// Los horarios de las actividades de Finde en familia y Bungalows, como salen de
/// Programación de actividades. Las que están en pausa no aparecen.
export function HorariosDeActividades({
  programacion,
  horarioDelPredio,
}: {
  programacion: Programacion
  horarioDelPredio?: string
}) {
  const actividades = horariosParaLaWeb(programacion)
  return (
    <div>
      <dl className="divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
        {actividades.map((actividad) => {
          const detalle = [actividad.edades === "Todas las edades" ? "" : actividad.edades, textoDeDias(actividad.dias) === "Sáb, dom y feriados" ? "" : textoDeDias(actividad.dias), actividad.nota].filter(Boolean).join(" · ")
          return (
            <div key={actividad.nombre} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
              <dt>
                <span className="font-semibold">{actividad.nombre}</span>
                {detalle ? <span className="block text-sm text-ink/65">{detalle}</span> : null}
              </dt>
              <dd className="font-semibold tabular-nums sm:text-right">{textoDeHorario(actividad)}</dd>
            </div>
          )
        })}
        {horarioDelPredio ? (
          <div className="grid gap-1 bg-green-soft px-4 py-3 sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-4">
            <dt className="font-semibold">Horario del predio</dt>
            <dd className="font-semibold tabular-nums sm:text-right">{horarioDelPredio}</dd>
          </div>
        ) : null}
      </dl>
      {programacion.aclaracion ? <p className="mt-3 text-sm leading-relaxed text-ink/70">{programacion.aclaracion}</p> : null}
    </div>
  )
}
