import { puedeVer, type PanelId } from "@/lib/panel/roles"

// Who can open a reservation's detail page. Clientes y WhatsApp opens it read-only:
// it sees the data and can write by WhatsApp, but cannot confirm, check in or cancel payments.
export const panelesDeLaFicha = ["reservas", "puerta", "caja", "clientes"] as const satisfies readonly PanelId[]

export function permisosDeFicha(rol: string | null | undefined) {
  const veReservas = puedeVer(rol, "reservas")
  const veClientes = puedeVer(rol, "clientes")
  const marcaIngresos = puedeVer(rol, "puerta")
  const veCaja = puedeVer(rol, "caja")
  const volver =
    veReservas || marcaIngresos
      ? { href: "/panel/puerta", texto: "Volver a Puerta" }
      : veCaja
        ? { href: "/panel/caja", texto: "Volver a la Caja" }
        : { href: "/panel/clientes", texto: "Volver a Clientes" }
  return {
    veReservas,
    veClientes,
    marcaIngresos,
    anulaCobros: marcaIngresos || veCaja,
    escribeWhatsapp: veClientes || marcaIngresos,
    volver,
  }
}
