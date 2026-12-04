export const ROLES = ["admin", "reservas", "puerta", "clientes", "bar", "restaurante", "caja", "tesoreria", "mantenimiento", "programacion", "profesor"] as const
export type Rol = (typeof ROLES)[number]

// Cada panel se habilita con un rol (o varios); Dirección (admin) ve todos. Reservas y
// Lugares ya no van en el menú, porque están dentro de Puerta, pero sus permisos siguen
// valiendo: confirmar y cancelar reservas pide el rol reservas. El menú se arma en dos
// bloques, como la maqueta: lo del día a día y la administración.
export const paneles = [
  { id: "hoy", nombre: "Hoy", href: "/panel/hoy", listo: true, rol: ROLES, bloque: "operacion" },
  { id: "ocupacion", nombre: "Ocupación", href: "/panel/ocupacion", listo: true, rol: "reservas", bloque: "operacion" },
  { id: "reservas", nombre: "Reservas", href: "/panel/puerta", listo: true, rol: "reservas", bloque: "operacion", enMenu: false },
  { id: "lugares", nombre: "Lugares", href: "/panel/puerta/lugares", listo: true, rol: "reservas", bloque: "operacion", enMenu: false },
  { id: "puerta", nombre: "Puerta", href: "/panel/puerta", listo: true, rol: ["puerta", "reservas"], bloque: "operacion" },
  { id: "restaurante", nombre: "Restaurante", href: "/panel/restaurante", listo: true, rol: "restaurante", bloque: "operacion" },
  { id: "bar", nombre: "Bar", href: "/panel/bar", listo: true, rol: "bar", bloque: "operacion" },
  { id: "actividades", nombre: "Actividades", href: "/panel/actividades", listo: true, rol: "profesor", bloque: "operacion" },
  { id: "caja", nombre: "Caja Principal", href: "/panel/caja", listo: true, rol: "caja", bloque: "operacion" },
  { id: "tesoreria", nombre: "Tesorería", href: "/panel/tesoreria", listo: true, rol: "tesoreria", bloque: "administracion" },
  { id: "clientes", nombre: "Clientes y WhatsApp", href: "/panel/clientes", listo: true, rol: "clientes", bloque: "administracion" },
  { id: "programacion", nombre: "Programación de actividades", href: "/panel/programacion", listo: true, rol: "programacion", bloque: "administracion" },
  { id: "mantenimiento", nombre: "Mantenimiento", href: "/panel/mantenimiento", listo: true, rol: "mantenimiento", bloque: "administracion" },
  { id: "general", nombre: "General", href: "/panel/general", listo: true, rol: "admin", bloque: "administracion" },
  { id: "sitio", nombre: "Sitio web", href: "/panel/sitio", listo: true, rol: "admin", bloque: "administracion" },
  { id: "usuarios", nombre: "Usuarios y permisos", href: "/panel/usuarios", listo: true, rol: "admin", bloque: "administracion" },
] as const satisfies readonly { id: string; nombre: string; href: string; listo: boolean; rol: Rol | readonly Rol[]; bloque: "operacion" | "administracion"; enMenu?: boolean }[]

export type PanelId = (typeof paneles)[number]["id"]

// Better Auth guarda los roles de un usuario separados por coma.
export function rolesDe(rol: string | null | undefined): Rol[] {
  return (rol ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is Rol => (ROLES as readonly string[]).includes(item))
}

export function puedeVer(rol: string | null | undefined, panel: PanelId) {
  const roles = rolesDe(rol)
  if (roles.includes("admin")) return true
  const requerido: Rol | readonly Rol[] = paneles.find((item) => item.id === panel)!.rol
  return (typeof requerido === "string" ? [requerido] : requerido).some((cual) => roles.includes(cual))
}

/// Los paneles del menú que puede abrir.
export function panelesDe(rol: string | null | undefined) {
  return paneles.filter((panel) => !("enMenu" in panel && panel.enMenu === false) && puedeVer(rol, panel.id))
}

export const etiquetaDeRol: Record<Rol, string> = {
  admin: "Dirección",
  reservas: "Reservas",
  puerta: "Puerta",
  clientes: "Clientes y WhatsApp",
  bar: "Bar",
  restaurante: "Restaurante",
  caja: "Caja Principal",
  tesoreria: "Tesorería",
  mantenimiento: "Mantenimiento",
  programacion: "Programación de actividades",
  profesor: "Profesor de actividad",
}
