"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

const SELECTOR = "[data-revelar]:not([data-visible])"

/// Hace aparecer con un fundido lo marcado con `data-revelar` cuando entra en pantalla
/// (`data-revelar="grupo"` anima a sus hijos uno tras otro). Lo que ya se ve se marca
/// visible antes de activar el efecto, así no parpadea, y lo que aparece después (un paso
/// nuevo de la reserva, por ejemplo) también se observa. Con «reducir movimiento» el CSS
/// no anima nada.
export function RevelarAlBajar() {
  const ruta = usePathname()

  useEffect(() => {
    const mostrar = (elemento: Element) => ((elemento as HTMLElement).dataset.visible = "true")
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(SELECTOR).forEach(mostrar)
      return
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue
          mostrar(entrada.target)
          observador.unobserve(entrada.target)
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    )
    const sumar = (raiz: ParentNode) => {
      const nuevos = [...(raiz instanceof Element && raiz.matches(SELECTOR) ? [raiz] : []), ...raiz.querySelectorAll(SELECTOR)]
      for (const elemento of nuevos) {
        if (elemento.getBoundingClientRect().top < window.innerHeight * 0.92) mostrar(elemento)
        else observador.observe(elemento)
      }
    }
    sumar(document)
    document.documentElement.classList.add("con-revelar")
    const cambios = new MutationObserver((mutaciones) => {
      for (const mutacion of mutaciones) for (const nodo of mutacion.addedNodes) if (nodo instanceof Element) sumar(nodo)
    })
    cambios.observe(document.body, { childList: true, subtree: true })
    return () => {
      observador.disconnect()
      cambios.disconnect()
    }
  }, [ruta])

  return null
}
