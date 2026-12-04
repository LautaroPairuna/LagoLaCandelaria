import { ROLES, type Rol } from "@/lib/panel/roles"

export type ColumnaDePermiso = { rol: Rol; nombre: string }

/// Las columnas de Usuarios y permisos, en los tres bloques de la maqueta.
export const gruposDePermisos: { nombre: "Operación" | "Administración" | "Dirección"; columnas: ColumnaDePermiso[] }[] = [
  {
    nombre: "Operación",
    columnas: [
      { rol: "reservas", nombre: "Reservas" },
      { rol: "puerta", nombre: "Puerta" },
      { rol: "restaurante", nombre: "Restaurante" },
      { rol: "bar", nombre: "Bar" },
      { rol: "profesor", nombre: "Actividades" },
      { rol: "clientes", nombre: "Clientes y WhatsApp" },
    ],
  },
  {
    nombre: "Administración",
    columnas: [
      { rol: "caja", nombre: "Caja Principal" },
      { rol: "tesoreria", nombre: "Tesorería" },
      { rol: "programacion", nombre: "Programación de actividades" },
      { rol: "mantenimiento", nombre: "Mantenimiento" },
    ],
  },
  { nombre: "Dirección", columnas: [{ rol: "admin", nombre: "Ve todo y da permisos" }] },
]

export function alternarPermiso(actuales: readonly Rol[], rol: Rol): Rol[] {
  const siguientes = actuales.includes(rol) ? actuales.filter((item) => item !== rol) : [...actuales, rol]
  return ROLES.filter((item) => siguientes.includes(item))
}
