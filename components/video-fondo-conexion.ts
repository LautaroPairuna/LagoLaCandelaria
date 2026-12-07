export type ConexionDelNavegador = { saveData?: boolean; effectiveType?: string }

const CONEXIONES_LENTAS = new Set(["slow-2g", "2g", "3g"])

/// El video de fondo es decorativo: no se carga con movimiento reducido, ahorro de datos
/// ni conexión lenta (queda el poster).
export function debeCargarElVideo({ reducirMovimiento, conexion }: { reducirMovimiento: boolean; conexion?: ConexionDelNavegador }) {
  if (reducirMovimiento) return false
  if (conexion?.saveData) return false
  return !(conexion?.effectiveType && CONEXIONES_LENTAS.has(conexion.effectiveType))
}
