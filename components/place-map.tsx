"use client"

import { useEffect, useRef } from "react"
import type { Map as LeafletMap } from "leaflet"

import "leaflet/dist/leaflet.css"

import { fotoUrl } from "@/lib/fotos"
import { mapPoint, mapUrl } from "@/lib/site"


export function PlaceMap() {
  const node = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = node.current
    if (!el) return

    let map: LeafletMap | undefined
    let cancelled = false
    const onResize = () => map?.invalidateSize()

    void (async () => {
      const L = (await import("leaflet")).default
      if (cancelled) return

      map = L.map(el, {
        // Un poco al norte del predio: abajo a la izquierda va la tarjeta con la dirección.
        center: [mapPoint.lat + 0.0016, mapPoint.lng + 0.0012],
        zoom: 15.5,
        zoomSnap: 0.5,
        zoomControl: false,
        scrollWheelZoom: false,
        dragging: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
        touchZoom: false,
        attributionControl: true,
      })

      // Vista satelital: en zona rural un mapa de calles queda vacío; desde arriba se ven el lago y el predio.
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
        maxZoom: 18,
        attribution: "&copy; Esri, Maxar, Earthstar Geographics",
      }).addTo(map)

      const icon = L.divIcon({
        className: "logo-pin",
        html: `<img src="${fotoUrl("/logo.png", 136)}" alt="" width="68" height="68" /><i></i>`,
        iconSize: [72, 86],
        iconAnchor: [36, 82],
      })

      L.marker([mapPoint.lat, mapPoint.lng], {
        icon,
        keyboard: false,
        interactive: false,
        title: "Lago La Candelaria",
      })
        .bindTooltip("Lago La Candelaria", { permanent: true, direction: "right", offset: [30, -48], className: "pin-etiqueta" })
        .addTo(map)

      requestAnimationFrame(onResize)
      window.addEventListener("resize", onResize)
    })()

    return () => {
      cancelled = true
      window.removeEventListener("resize", onResize)
      map?.remove()
    }
  }, [])

  return (
    <div className="place-map-frame">
      <div
        ref={node}
        className="place-map"
        role="img"
        aria-label="Mapa de Tristán Suárez con la ubicación de Lago La Candelaria, en Blas Parera 6100."
      />
      <a
        className="place-map-open"
        href={mapUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Abrir Lago La Candelaria en Google Maps, Blas Parera, Tristán Suárez"
      />
    </div>
  )
}
