import { puedeVer } from "@/lib/panel/roles"

export type RespuestaDeConfirmacion = "CONFIRMO" | "CANCELO" | "SIN_RESPUESTA"

// Clientes y WhatsApp notes the answer to the day-before message, but "no viene" cancels the
// reservation and frees its places, so that one needs the Reservas permission.
export function puedeResponder(rol: string | null | undefined, respuesta: RespuestaDeConfirmacion) {
  if (respuesta === "CANCELO") return puedeVer(rol, "reservas")
  return puedeVer(rol, "reservas") || puedeVer(rol, "clientes")
}
