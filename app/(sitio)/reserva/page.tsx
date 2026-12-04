import { redirect } from "next/navigation"

import { buscarPropuesta, buscarPropuestaEstudiantil, destinoDeVisitaVieja, enlaceDeReserva } from "@/lib/propuestas"

function primero(valor: string | string[] | undefined) {
  return Array.isArray(valor) ? valor[0] : valor
}

export default async function ReservaPage({ searchParams }: PageProps<"/reserva">) {
  const params = await searchParams
  const propuesta = buscarPropuesta(primero(params.propuesta))

  if (!propuesta) {
    const destinoViejo = destinoDeVisitaVieja(primero(params.visita) ?? primero(params.interes))
    redirect(destinoViejo ?? enlaceDeReserva())
  }

  const opcionPedida = primero(params.opcion)
  const opcionValida =
    propuesta.id === "estudiantil"
      ? buscarPropuestaEstudiantil(opcionPedida)?.id
      : propuesta.opciones.find((item) => item.id === opcionPedida)?.id
  redirect(enlaceDeReserva(propuesta.id, opcionValida))
}
