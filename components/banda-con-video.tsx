import { VideoFondo } from "@/components/video-fondo"
import type { VideoDeFondo } from "@/lib/contenido/campos"
import { fotoUrl } from "@/lib/fotos"

export function BandaConVideo({ id, titulo, video, children }: { id: string; titulo: string; video: VideoDeFondo; children: React.ReactNode }) {
  return (
    <section data-revelar aria-labelledby={`${id}-titulo`} className="ubicacion-section section-snap">
      <VideoFondo src={video.src} poster={fotoUrl(video.poster, 1280)} className="ubicacion-video" diferido />
      <div className="ubicacion-frame">
        <div className="ubicacion-col w-full max-w-3xl flex-1">
          <h2 id={`${id}-titulo`} className="ubicacion-title font-display">
            {titulo}
          </h2>
          {children}
        </div>
      </div>
    </section>
  )
}
