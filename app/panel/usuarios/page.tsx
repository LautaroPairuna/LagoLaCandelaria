import type { Metadata } from "next"

import { UsuariosYPermisos } from "@/components/panel/usuarios/permisos"
import { rolesDe } from "@/lib/panel/roles"
import { exigirPanel } from "@/lib/panel/sesion"
import { db } from "@/lib/prisma"

export const metadata: Metadata = { title: "Usuarios y permisos" }

export default async function Usuarios() {
  const sesion = await exigirPanel("usuarios")
  const [usuarios, asignaciones] = await Promise.all([
    db().user.findMany({ orderBy: [{ banned: "asc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, banned: true } }),
    db().profesorDeActividad.findMany({ select: { userId: true, actividad: true } }),
  ])
  const personas = usuarios.map((usuario) => ({
    id: usuario.id,
    nombre: usuario.name,
    email: usuario.email,
    roles: rolesDe(usuario.role),
    actividades: asignaciones.filter((fila) => fila.userId === usuario.id).map((fila) => fila.actividad),
    deshabilitado: Boolean(usuario.banned),
  }))

  return (
    <main className="px-4 py-6 md:px-8 md:py-8">
      <h1 className="font-display text-3xl tracking-tight md:text-4xl">Usuarios y permisos</h1>
      <p className="mt-1 text-sm text-panel-muted">Quién entra al panel y a qué. Solo Dirección puede dar permisos.</p>
      <div className="mt-6">
        <UsuariosYPermisos personas={personas} yo={sesion.user.id} />
      </div>
    </main>
  )
}
