import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, Printer, ArrowRight, CheckCircle2 } from 'lucide-react'
import { formatFecha } from '../../services/ordenesService'
import FotosOrden from './FotosOrden'

export default function ComprobanteOrden({ orden, onCerrar }) {
  const navigate = useNavigate()
  const [fotosOrden, setFotosOrden] = useState(orden.fotos ?? [])

  // ── WhatsApp ────────────────────────────────────────────────────────────────
  function enviarWhatsApp() {
    const tel = orden.cliente?.telefono?.replace(/\D/g, '')
    if (!tel) { alert('Esta orden no tiene teléfono registrado.'); return }
    const numero = tel.startsWith('57') ? tel : `57${tel}`

    const msg = [
      `🛠️ *DONDE MARIANO & SEBAS*`,
      `*Comprobante de ingreso*`,
      ``,
      `📋 *N° de recibo:* ${orden.numeroOrden}`,
      `📅 *Fecha:* ${formatFecha(orden.fechaIngreso)}`,
      ``,
      `👤 *Cliente:* ${orden.cliente?.nombre}`,
      `🔧 *Equipo:* ${orden.equipo}`,
      `❓ *Problema:* ${orden.problema}`,
      orden.tecnicoNombre ? `👨‍🔧 *Técnico:* ${orden.tecnicoNombre}` : null,
      ``,
      `📌 *Estado:* Recibido`,
      ``,
      `_Guarde su número de recibo. Le avisaremos cuando su equipo esté listo. ¡Gracias!_ 🙏`,
    ].filter(Boolean).join('\n')

    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function imprimir() { window.print() }

  return (
    <>
      {/* Comprobante para impresión — diseño talonario */}
      <div id="comprobante-impresion" style={{ display: 'none' }}>
        <div style={{ maxWidth: 420, margin: '0 auto', fontFamily: 'Arial, sans-serif', border: '2px solid #1A1A1A', padding: 0 }}>

          {/* Cabecera */}
          <div style={{ display: 'flex', alignItems: 'center', borderBottom: '2px solid #1A1A1A', padding: '10px 14px', gap: 12 }}>
            <img src="/logo.png" alt="Logo" style={{ width: 60, height: 60, objectFit: 'contain', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>FERRETERÍA</p>
              <p style={{ margin: '1px 0', fontSize: 13, fontWeight: 900, textTransform: 'uppercase' }}>DONDE MARIANO & SEBAS</p>
              <p style={{ margin: 0, fontSize: 9, color: '#555' }}>Electrónica · Cerrajería · Electricidad · Construcción</p>
              <p style={{ margin: '2px 0 0', fontSize: 9, color: '#555' }}>Calle 140A No. 7A-53 Belmira Plaza · Local 17</p>
              <p style={{ margin: 0, fontSize: 9, color: '#555' }}>Tel: (601) 614 1341 · (601) 627 3104 · Cel: 323 835 1895</p>
            </div>
            {/* N° de orden */}
            <div style={{ border: '2px solid #cc0000', borderRadius: 4, padding: '4px 10px', textAlign: 'center', flexShrink: 0 }}>
              <p style={{ margin: 0, fontSize: 9, color: '#cc0000', fontWeight: 700 }}>N°</p>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 900, color: '#cc0000' }}>{orden.numeroOrden}</p>
            </div>
          </div>

          {/* Campos del recibo */}
          <div style={{ padding: '10px 14px' }}>
            {[
              ['Fecha',     formatFecha(orden.fechaIngreso)],
              ['Nombre',    orden.cliente?.nombre],
              ['Teléfono',  orden.cliente?.telefono || ''],
            ].map(([label, valor]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'baseline', borderBottom: '1px solid #ccc', padding: '5px 0', fontSize: 12 }}>
                <span style={{ fontWeight: 700, minWidth: 80 }}>{label}:</span>
                <span style={{ flex: 1 }}>{valor}</span>
              </div>
            ))}

            {/* Descripción del aparato */}
            <div style={{ borderBottom: '1px solid #ccc', padding: '5px 0', fontSize: 12 }}>
              <span style={{ fontWeight: 700 }}>Descripción aparatos:</span>
              <span style={{ marginLeft: 8 }}>{orden.equipo}</span>
            </div>

            {/* Descripción / Problema */}
            <div style={{ borderBottom: '1px solid #ccc', padding: '5px 0', fontSize: 12, minHeight: 32 }}>
              <span style={{ fontWeight: 700 }}>Descripción del problema:</span>
              <span style={{ marginLeft: 8 }}>{orden.problema}</span>
            </div>

            {/* Observaciones */}
            <div style={{ borderBottom: '1px solid #ccc', padding: '5px 0', fontSize: 12, minHeight: 32 }}>
              <span style={{ fontWeight: 700 }}>Observaciones:</span>
              <span style={{ marginLeft: 8 }}>{orden.observaciones || ''}</span>
            </div>

            {/* Garantía */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '8px 0', fontSize: 12, borderBottom: '1px solid #ccc' }}>
              <span style={{ fontWeight: 700 }}>Garantía:</span>
              <span>{orden.garantia === true ? '☑' : '☐'} Sí</span>
              <span>{orden.garantia === false ? '☑' : '☐'} No</span>
            </div>
          </div>

          {/* Pie */}
          <div style={{ borderTop: '2px solid #1A1A1A', padding: '8px 14px', textAlign: 'center', background: '#f9f9f9' }}>
            <p style={{ margin: 0, fontSize: 10, fontStyle: 'italic', fontWeight: 700 }}>"Excelencia, honestidad y servicio desde 1989"</p>
            <p style={{ margin: '4px 0 0', fontSize: 9, color: '#777' }}>Nota: Después de 90 días no respondemos por ningún aparato sin reclamar.</p>
          </div>

        </div>
      </div>

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">

          {/* Cabecera */}
          <div className="bg-dm-black px-6 py-5 text-center">
            <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-400
                            flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 size={24} className="text-green-400" />
            </div>
            <p className="text-white font-bold text-base">¡Orden creada!</p>
            <p className="text-xs text-gray-400 mt-0.5">N° de recibo</p>
            <p className="text-dm-yellow font-bold text-3xl mt-0.5">{orden.numeroOrden}</p>
          </div>

          {/* Resumen */}
          <div className="px-5 py-3 space-y-1.5 border-b border-gray-100">
            {[
              ['Cliente',  orden.cliente?.nombre],
              ['Equipo',   orden.equipo],
              ['Ingreso',  formatFecha(orden.fechaIngreso)],
              ['Técnico',  orden.tecnicoNombre || 'Sin asignar'],
              ['Garantía', orden.garantia ? 'Sí' : 'No'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-gray-400">{label}</span>
                <span className="font-medium text-dm-black truncate max-w-[60%] text-right">{val}</span>
              </div>
            ))}
            {orden.observaciones && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Observaciones</span>
                <span className="font-medium text-dm-black truncate max-w-[60%] text-right">{orden.observaciones}</span>
              </div>
            )}
          </div>

          {/* Fotos */}
          <div className="px-5 py-3 border-b border-gray-100">
            <FotosOrden
              ordenId={orden.id}
              fotos={fotosOrden}
              onActualizar={urls => setFotosOrden(urls)}
            />
          </div>

          {/* Acciones */}
          <div className="px-5 py-4 space-y-2">

            {/* WhatsApp */}
            <button
              onClick={enviarWhatsApp}
              disabled={!orden.cliente?.telefono}
              className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600
                         text-white font-semibold py-2.5 rounded-xl transition-colors cursor-pointer
                         disabled:opacity-40 disabled:cursor-not-allowed text-sm"
            >
              <MessageCircle size={17} />
              Enviar recibo por WhatsApp
              {!orden.cliente?.telefono && <span className="text-xs opacity-70">(sin teléfono)</span>}
            </button>

            {/* Imprimir */}
            <button
              onClick={imprimir}
              className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200
                         text-dm-black font-semibold py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              <Printer size={17} />
              Imprimir comprobante
            </button>

            {/* Ver orden */}
            <button
              onClick={() => navigate(`/ordenes/${orden.id}`)}
              className="w-full flex items-center justify-center gap-2 btn-primary py-2.5 text-sm"
            >
              Ver orden completa
              <ArrowRight size={15} />
            </button>

            <button
              onClick={onCerrar}
              className="w-full text-center text-sm text-gray-400 hover:text-gray-600 py-1 cursor-pointer"
            >
              Crear otra orden
            </button>
          </div>

        </div>
      </div>
    </>
  )
}
