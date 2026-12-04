import { describe, expect, it } from "vitest"

import { alternarPermiso, gruposDePermisos } from "@/lib/panel/permisos"
import { ROLES } from "@/lib/panel/roles"

describe("permisos por persona", () => {
  it("la grilla tiene una columna por cada rol, en tres bloques", () => {
    expect(gruposDePermisos.map((grupo) => grupo.nombre)).toEqual(["Operación", "Administración", "Dirección"])
    const columnas = gruposDePermisos.flatMap((grupo) => grupo.columnas.map((columna) => columna.rol))
    expect([...columnas].sort()).toEqual([...ROLES].sort())
    expect(gruposDePermisos.at(-1)?.columnas.map((columna) => columna.rol)).toEqual(["admin"])
  })

  it("tildar suma el permiso y destildar lo saca, en el orden de los roles", () => {
    expect(alternarPermiso(["bar"], "reservas")).toEqual(["reservas", "bar"])
    expect(alternarPermiso(["reservas", "bar"], "reservas")).toEqual(["bar"])
    expect(alternarPermiso([], "caja")).toEqual(["caja"])
  })
})
