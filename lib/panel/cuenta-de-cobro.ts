import type { Prisma } from "@/generated/prisma/client"
import { db } from "@/lib/prisma"
import type { FormaPago } from "@/generated/prisma/enums"
import { ErrorHumano } from "@/lib/errores"
import { cuentaParaCobrar, mensajeDeCajaInactiva, type EstadoDeCaja } from "@/lib/panel/tesoreria"

/// En qué cuenta entra un cobro: ninguna si es en efectivo; si no, la cuenta para cobrar.
export async function cuentaDeCobro(cliente: Prisma.TransactionClient, forma: FormaPago) {
  if (forma === "EFECTIVO") return null
  const cuentas = await cliente.cuentaBancaria.findMany({ select: { id: true, activa: true, paraCobrar: true }, orderBy: { id: "asc" } })
  return cuentaParaCobrar(cuentas)
}

/// Frena lo que mueve plata de una caja en pausa o cerrada. Va al principio de la
/// transacción: bloquea la fila de la caja hasta el final, así nadie la pausa o la cierra
/// en el medio (y quien la cierra espera a que termine este movimiento).
export async function exigirCajaActiva(cliente: Prisma.TransactionClient, seccion: string | string[], que: string) {
  // Varias cajas (las dos puntas de una transferencia) se bloquean siempre en el mismo
  // orden, para que dos movimientos cruzados no se traben entre sí.
  if (Array.isArray(seccion)) {
    for (const una of [...new Set(seccion)].sort()) await exigirCajaActiva(cliente, una, que)
    return
  }
  const [caja] = await cliente.$queryRaw<{ estado: EstadoDeCaja }[]>`SELECT estado FROM cajas WHERE seccion = ${seccion} FOR UPDATE`
  const problema = mensajeDeCajaInactiva(seccion, caja?.estado ?? "ACTIVA", que)
  if (problema) throw new ErrorHumano(problema)
}

/// Lo mismo, sin bloquear: para avisar antes de guardar algo que después no se podría cobrar.
export async function exigirCajaActivaAntes(seccion: string, que: string) {
  const caja = await db().caja.findUnique({ where: { seccion }, select: { estado: true } })
  const problema = mensajeDeCajaInactiva(seccion, caja?.estado ?? "ACTIVA", que)
  if (problema) throw new ErrorHumano(problema)
}
