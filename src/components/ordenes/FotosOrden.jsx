import { useRef, useState } from 'react'
import { Camera, X, Upload, ZoomIn } from 'lucide-react'
import { actualizarOrden } from '../../services/ordenesService'
import { useToast } from '../../contexts/ToastContext'

const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

export default function FotosOrden({ ordenId, fotos = [], onActualizar }) {
  const { showToast } = useToast()
  const inputRef = useRef(null)
  const [subiendo, setSubiendo] = useState(false)
  const [fotoAmpliada, setFotoAmpliada] = useState(null)

  async function subirFotos(archivos) {
    if (!archivos?.length) return
    setSubiendo(true)
    try {
      const urls = []
      for (const archivo of archivos) {
        const fd = new FormData()
        fd.append('file', archivo)
        fd.append('upload_preset', PRESET)
        fd.append('folder', `dms_ordenes/${ordenId}`)
        const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, {
          method: 'POST',
          body: fd,
        })
        const data = await res.json()
        if (data.secure_url) urls.push(data.secure_url)
      }
      const nuevasFotos = [...fotos, ...urls]
      await actualizarOrden(ordenId, { fotos: nuevasFotos })
      onActualizar(nuevasFotos)
      showToast(`${urls.length} foto(s) subida(s)`, 'success')
    } catch {
      showToast('Error al subir foto(s)', 'error')
    } finally {
      setSubiendo(false)
    }
  }

  async function eliminarFoto(url) {
    const nuevasFotos = fotos.filter(f => f !== url)
    await actualizarOrden(ordenId, { fotos: nuevasFotos })
    onActualizar(nuevasFotos)
    showToast('Foto eliminada', 'info')
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide flex items-center gap-1.5">
          <Camera size={14} /> Fotos del equipo
        </h3>
        <button
          onClick={() => inputRef.current?.click()}
          disabled={subiendo}
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg
                     bg-dm-yellow/10 hover:bg-dm-yellow text-dm-black transition-colors cursor-pointer
                     disabled:opacity-50"
        >
          <Upload size={13} />
          {subiendo ? 'Subiendo...' : 'Agregar fotos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          className="hidden"
          onChange={e => subirFotos(Array.from(e.target.files))}
        />
      </div>

      {fotos.length === 0 ? (
        <p className="text-xs text-gray-300 italic text-center py-4">Sin fotos adjuntas</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {fotos.map((url, i) => (
            <div key={i} className="relative group aspect-square rounded-lg overflow-hidden bg-gray-100">
              <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => setFotoAmpliada(url)}
                  className="p-1.5 bg-white/80 rounded-full text-dm-black hover:bg-white cursor-pointer"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  onClick={() => eliminarFoto(url)}
                  className="p-1.5 bg-red-500/80 rounded-full text-white hover:bg-red-500 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Foto ampliada */}
      {fotoAmpliada && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setFotoAmpliada(null)}
        >
          <button className="absolute top-4 right-4 text-white cursor-pointer">
            <X size={28} />
          </button>
          <img src={fotoAmpliada} alt="Foto ampliada" className="max-w-full max-h-full rounded-lg" />
        </div>
      )}
    </div>
  )
}
