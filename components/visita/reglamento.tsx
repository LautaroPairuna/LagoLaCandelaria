import { HorariosDeActividades } from "@/components/visita/horarios-de-actividades"
import { contenidoDelSitio, programacionDelSitio } from "@/lib/contenido/leer"
import { reglamentos as deFabrica, type TipoDeReglamento } from "@/lib/reglamentos"

/// El reglamento de un tipo de reserva y, si corresponde, el horario de actividades.
export async function ReglamentoVista({ tipo, titulo = true }: { tipo: TipoDeReglamento; titulo?: boolean }) {
  const [{ reglamentos }, programacion] = await Promise.all([contenidoDelSitio(), programacionDelSitio()])
  const reglamento = {
    titulo: reglamentos[tipo].titulo,
    reglas: reglamentos[tipo].reglas.map((item) => item.texto),
    parrafos: reglamentos[tipo].parrafos.map((item) => item.texto),
    conHorarios: deFabrica[tipo].conHorarios,
  }
  return (
    <div className="space-y-6">
      <div>
        {titulo ? <h2 className="font-display text-3xl tracking-tight">{reglamento.titulo}</h2> : null}
        <ul className="mt-3 space-y-2">
          {reglamento.reglas.map((regla) => (
            <li key={regla} className="flex gap-3 leading-relaxed">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-orange" />
              {regla}
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 text-ink/75">
          {reglamento.parrafos.map((parrafo) => (
            <p key={parrafo} className="leading-relaxed">
              {parrafo}
            </p>
          ))}
          <p className="font-semibold">La administración</p>
        </div>
      </div>
      {reglamento.conHorarios ? (
        <div>
          <h2 className="font-display text-3xl tracking-tight">Horario de actividades</h2>
          <div className="mt-3">
            <HorariosDeActividades programacion={programacion} horarioDelPredio={reglamentos.horarioDelPredio} />
          </div>
        </div>
      ) : null}
    </div>
  )
}
