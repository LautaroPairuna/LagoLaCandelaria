import Link from "next/link"

import { BotonReservar } from "@/components/site-header"

const secundario =
  "button-outline inline-flex h-14 items-center justify-center rounded-full bg-cream px-7 text-lg font-extrabold text-ink shadow-[0_12px_32px_rgba(20,25,20,0.34)] sm:h-16 sm:text-xl"

export function PortalesInicio() {
  return (
    <ul className="mx-auto flex w-full max-w-[40rem] flex-col items-stretch gap-3 sm:flex-row sm:justify-center sm:gap-4">
      <li>
        <BotonReservar className="h-14 w-full px-8 text-lg ring-2 ring-cream sm:h-16 sm:text-xl" />
      </li>
      <li>
        <Link href="/cotizar" className={`${secundario} w-full`}>
          Cotizar
        </Link>
      </li>
      <li>
        <Link href="/mi-reserva" className={`${secundario} w-full`}>
          Ver mi reserva
        </Link>
      </li>
    </ul>
  )
}
