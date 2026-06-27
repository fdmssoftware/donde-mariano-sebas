import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, ChevronLeft, CheckCircle2, MessageCircle, Calendar, ArrowRight } from 'lucide-react'
import { crearCita, TIPOS_SERVICIO, formatFechaHora, googleCalendarUrl, whatsAppCita } from '../../services/citasService'
import { obtenerUsuarios } from '../../services/usuariosService'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

export default function NuevaCita() {
  const { user }               = useAuth()
  const { showToast }          = useToast()
  const navigate               = useNavigate()
  const { abierto, abrir, cerrar } = useSidebar()

  const [citaCreada, setCitaCreada] = useState(null)
  const [tecnicos, setTecnicos]     = useState([])
  const [guardando, setGuardando]   = useState(false)

  // Fecha y hora de mañana como valor por defecto
  const manana = new Date()
  manana.setDate(manana.getDate() + 1)
  manana.setHours(9, 0, 0, 0)
  const fechaDefault = manana.toISOString().slice(0, 16) // yyyy-mm-ddThh:mm

  const [form, setForm] = useState({
    clienteNombre:    '',
    clienteTelefono:  '',
    clienteDireccion: '',
    tipoServicio:     TIPOS_SERVICIO[0],
    equipo:           '',
    notas:            '',
    tecnicoId:        '',
    tecnicoNombre:    '',
    fechaVisita:      fechaDefault,
  })

  useEffect(() => {
    obtenerUsuarios()
      .then(lista => setTecnicos(lista.filter(u => u.activo && u.rol === 'tecnico')))
      .catch(() => {})
  }, [])

  function set(campo, valor) {
    setForm(f => ({ ...f, [campo]: valor }))
  }

  function seleccionarTecnico(uid) {
    const t = tecnicos.find(u => u.uid === uid)
    setForm(f => ({ ...f, tecnicoId: uid, tecnicoNombre: t?.nombre ?? '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.clienteNombre.trim())    { showToast('El nombre del cliente es obligatorio', 'error'); return }
    if (!form.clienteDireccion.trim()) { showToast('La dirección es obligatoria', 'error'); return }
    if (!form.equipo.trim())           { showToast('El equipo/artículo es obligatorio', 'error'); return }
    if (!form.fechaVisita)             { showToast('La fecha y hora de visita son obligatorias', 'error'); return }

    setGuardando(true)
    try {
      const cita = await crearCita({
        cliente: {
          nombre:    form.clienteNombre.trim(),
          telefono:  form.clienteTelefono.trim(),
          direccion: form.clienteDireccion.trim(),
        },
        tipoServicio:    form.tipoServicio,
        equipo:          form.equipo.trim(),
        notas:           form.notas.trim(),
        fechaVisita:     new Date(form.fechaVisita).toISOString(),
        tecnicoId:       form.tecnicoId,
        tecnicoNombre:   form.tecnicoNombre,
        creadoPor:       user.uid,
        creadoPorNombre: user.nombre,
      })
      showToast(`Cita ${cita.numeroCita} creada`, 'success')
      setCitaCreada(cita)
    } catch (err) {
      showToast(err.message ?? 'Error al crear la cita', 'error')
    } finally {
      setGuardando(false)
    }
  }

  // ── Comprobante de cita ──────────────────────────────────────────────────────
  if (citaCreada) {
    const waUrl  = whatsAppCita(citaCreada)
    const calUrl = googleCalendarUrl(citaCreada)

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">

          {/* Cabecera */}
          <div className="bg-dm-black px-6 py-5 text-center">
            <div className="w-12 h-12 rounded-full bg-green-500/20 border-2 border-green-400
                            flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 size={24} className="text-green-400" />
            </div>
            <p className="text-white font-bold text-base">¡Cita agendada!</p>
            <p className="text-xs text-gray-400 mt-0.5">N° de cita</p>
            <p className="text-dm-yellow font-bold text-3xl mt-0.5">{citaCreada.numeroCita}</p>
          </div>

          {/* Resumen */}
          <div className="px-5 py-3 space-y-1.5 border-b border-gray-100">
            {[
              ['Cliente',   citaCreada.cliente?.nombre],
              ['Dirección', citaCreada.cliente?.direccion],
              ['Servicio',  `${citaCreada.tipoServicio} — ${citaCreada.equipo}`],
              ['Fecha/Hora', formatFechaHora(citaCreada.fechaVisita)],
              ['Técnico',   citaCreada.tecnicoNombre || 'Sin asignar'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between text-sm">
                <span className="text-gray-400">{label}</span>
                <span className="font-medium text-dm-black truncate max-w-[60%] text-right">{val}</span>
              </div>
            ))}
          </div>

          {/* Acciones */}
          <div className="px-5 py-4 space-y-2">

            {/* WhatsApp */}
            <button
              onClick={() => waUrl && window.open(waUrl, '_blank')}
              disabled={!citaCreada.cliente?.telefono}
              className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600
                         text-white font-semibold py-2.5 rounded-xl transition-colors cursor-pointer
                         disabled:opacity-40 disabled:cursor-not-allowed text-sm"
            >
              <MessageCircle size={17} />
              Confirmar por WhatsApp
              {!citaCreada.cliente?.telefono && <span className="text-xs opacity-70">(sin teléfono)</span>}
            </button>

            {/* Google Calendar */}
            <a
              href={calUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100
                         text-blue-700 font-semibold py-2.5 rounded-xl transition-colors text-sm"
            >
              <Calendar size={17} />
              Agregar a Google Calendar
            </a>

            {/* Ver cita */}
            <button
              onClick={() => navigate(`/citas/${citaCreada.id}`)}
              className="w-full flex items-center justify-center gap-2 btn-primary py-2.5 text-sm"
            >
              Ver cita completa
              <ArrowRight size={15} />
            </button>

            <button
              onClick={() => {
                setCitaCreada(null)
                setForm({
                  clienteNombre: '', clienteTelefono: '', clienteDireccion: '',
                  tipoServicio: TIPOS_SERVICIO[0], equipo: '', notas: '',
                  tecnicoId: '', tecnicoNombre: '', fechaVisita: fechaDefault,
                })
              }}
              className="w-full text-center text-sm text-gray-400 hover:text-gray-600 py-1 cursor-pointer"
            >
              Agendar otra cita
            </button>
          </div>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
          <Menu size={22} />
        </button>
        <button
          onClick={() => navigate('/citas')}
          className="text-gray-300 hover:text-white cursor-pointer"
        >
          <ChevronLeft size={22} />
        </button>
        <span className="font-semibold">Nueva cita a domicilio</span>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Cliente */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Datos del cliente
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.clienteNombre}
                  onChange={e => set('clienteNombre', e.target.value)}
                  placeholder="Ej: María López"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={form.clienteTelefono}
                  onChange={e => set('clienteTelefono', e.target.value)}
                  placeholder="Ej: 300 123 4567"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dirección <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.clienteDireccion}
                  onChange={e => set('clienteDireccion', e.target.value)}
                  placeholder="Ej: Cra 7 # 45-12, Apto 301"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
            </div>
          </div>

          {/* Servicio */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Tipo de servicio
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Servicio
                </label>
                <select
                  value={form.tipoServicio}
                  onChange={e => set('tipoServicio', e.target.value)}
                  className="input-base bg-white"
                  disabled={guardando}
                >
                  {TIPOS_SERVICIO.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Equipo / Artículo <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.equipo}
                  onChange={e => set('equipo', e.target.value)}
                  placeholder="Ej: Lavadora Samsung 20kg"
                  className="input-base"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notas adicionales
                </label>
                <textarea
                  value={form.notas}
                  onChange={e => set('notas', e.target.value)}
                  placeholder="Ej: No centrifuga, solo en horario de mañana..."
                  rows={3}
                  className="input-base resize-none"
                  disabled={guardando}
                />
              </div>
            </div>
          </div>

          {/* Fecha y hora */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Fecha y hora de visita
            </h2>
            <input
              type="datetime-local"
              value={form.fechaVisita}
              onChange={e => set('fechaVisita', e.target.value)}
              className="input-base"
              disabled={guardando}
            />
          </div>

          {/* Técnico */}
          <div className="card">
            <h2 className="font-semibold text-dm-black mb-4 text-sm uppercase tracking-wide">
              Asignar técnico
            </h2>
            <select
              value={form.tecnicoId}
              onChange={e => seleccionarTecnico(e.target.value)}
              className="input-base bg-white"
              disabled={guardando}
            >
              <option value="">— Sin asignar —</option>
              {tecnicos.map(t => (
                <option key={t.uid} value={t.uid}>{t.nombre}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full btn-primary py-3 text-base"
          >
            {guardando ? 'Guardando...' : 'Agendar cita'}
          </button>

        </form>
      </main>
    </div>
  )
}
