import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Menu, ChevronLeft, Calendar, MessageCircle,
  User, MapPin, Wrench, Clock, CheckCircle2,
  XCircle, ChevronRight, Pencil, Save, X,
} from 'lucide-react'
import {
  obtenerCita, actualizarCita, cambiarEstadoCita,
  ESTADOS_CITA, FLUJO_ESTADOS, TIPOS_SERVICIO,
  formatFechaHora, formatFecha, googleCalendarUrl, whatsAppCita,
} from '../../services/citasService'
import { obtenerUsuarios } from '../../services/usuariosService'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

function BadgeEstado({ estado }) {
  const cfg = ESTADOS_CITA[estado] ?? ESTADOS_CITA.pendiente
  return (
    <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  )
}

export default function CitaDetalle() {
  const { id }                 = useParams()
  const navigate               = useNavigate()
  const { user, esAdmin, esEncargado } = useAuth()
  const { showToast }          = useToast()
  const { abierto, abrir, cerrar } = useSidebar()

  const [cita, setCita]         = useState(null)
  const [cargando, setCargando] = useState(true)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [tecnicos, setTecnicos] = useState([])

  const [editForm, setEditForm] = useState({})

  useEffect(() => {
    obtenerCita(id)
      .then(c => { setCita(c); setCargando(false) })
      .catch(() => setCargando(false))
  }, [id])

  function abrirEdicion() {
    setEditForm({
      tipoServicio:    cita.tipoServicio     ?? TIPOS_SERVICIO[0],
      equipo:          cita.equipo           ?? '',
      notas:           cita.notas            ?? '',
      tecnicoId:       cita.tecnicoId        ?? '',
      tecnicoNombre:   cita.tecnicoNombre    ?? '',
      fechaVisita:     cita.fechaVisita
        ? new Date(cita.fechaVisita instanceof Object && cita.fechaVisita.toDate
            ? cita.fechaVisita.toDate()
            : cita.fechaVisita).toISOString().slice(0, 16)
        : '',
      clienteNombre:    cita.cliente?.nombre    ?? '',
      clienteTelefono:  cita.cliente?.telefono  ?? '',
      clienteDireccion: cita.cliente?.direccion ?? '',
    })
    if (tecnicos.length === 0) {
      obtenerUsuarios()
        .then(lista => setTecnicos(lista.filter(u => u.activo && u.rol === 'tecnico')))
        .catch(() => {})
    }
    setEditando(true)
  }

  function seleccionarTecnico(uid) {
    const t = tecnicos.find(u => u.uid === uid)
    setEditForm(f => ({ ...f, tecnicoId: uid, tecnicoNombre: t?.nombre ?? '' }))
  }

  async function handleGuardar() {
    setGuardando(true)
    try {
      const datos = {
        tipoServicio:  editForm.tipoServicio,
        equipo:        editForm.equipo.trim(),
        notas:         editForm.notas.trim(),
        tecnicoId:     editForm.tecnicoId,
        tecnicoNombre: editForm.tecnicoNombre,
        fechaVisita:   editForm.fechaVisita ? new Date(editForm.fechaVisita).toISOString() : cita.fechaVisita,
        cliente: {
          nombre:    editForm.clienteNombre.trim(),
          telefono:  editForm.clienteTelefono.trim(),
          direccion: editForm.clienteDireccion.trim(),
        },
      }
      await actualizarCita(id, datos)
      setCita(c => ({ ...c, ...datos }))
      showToast('Cita actualizada', 'success')
      setEditando(false)
    } catch {
      showToast('Error al guardar', 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function handleCambiarEstado(nuevoEstado) {
    if (!cita) return
    try {
      const datos = await cambiarEstadoCita(id, nuevoEstado, user.nombre, cita)
      setCita(c => ({ ...c, ...datos }))
      showToast(`Estado: ${ESTADOS_CITA[nuevoEstado]?.label}`, 'success')
    } catch {
      showToast('Error al cambiar estado', 'error')
    }
  }

  if (cargando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-400 text-sm">Cargando...</p>
      </div>
    )
  }

  if (!cita) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500 mb-2">Cita no encontrada.</p>
          <button onClick={() => navigate('/citas')} className="text-dm-yellow hover:underline text-sm">
            Volver a citas
          </button>
        </div>
      </div>
    )
  }

  const waUrl  = whatsAppCita(cita)
  const calUrl = googleCalendarUrl(cita)
  const puedeEditarEstado = esAdmin || esEncargado
  const estadoActual = cita.estado

  // Próximo estado en el flujo (excluyendo cancelada)
  const idxActual  = FLUJO_ESTADOS.indexOf(estadoActual)
  const sigEstado  = idxActual >= 0 && idxActual < FLUJO_ESTADOS.length - 1
    ? FLUJO_ESTADOS[idxActual + 1]
    : null

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
            <Menu size={22} />
          </button>
          <button onClick={() => navigate('/citas')} className="text-gray-300 hover:text-white cursor-pointer">
            <ChevronLeft size={22} />
          </button>
          <div>
            <p className="font-bold text-dm-yellow leading-tight">{cita.numeroCita}</p>
            <p className="text-xs text-gray-400 leading-tight">{cita.cliente?.nombre}</p>
          </div>
        </div>
        {(esAdmin || esEncargado) && (
          <button
            onClick={abrirEdicion}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white
                       text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <Pencil size={14} />
            Editar
          </button>
        )}
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-4">

        {/* Estado actual + progresión */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Estado</h3>
            <BadgeEstado estado={estadoActual} />
          </div>

          {/* Barra de progresión */}
          <div className="flex items-center gap-1 mb-4">
            {FLUJO_ESTADOS.map((e, i) => {
              const completado = FLUJO_ESTADOS.indexOf(estadoActual) >= i || estadoActual === 'completada'
              return (
                <div key={e} className="flex items-center flex-1">
                  <div className={`h-2 flex-1 rounded-full transition-colors ${
                    completado ? 'bg-dm-yellow' : 'bg-gray-200'
                  }`} />
                  {i < FLUJO_ESTADOS.length - 1 && (
                    <div className={`w-1 ${completado ? 'bg-dm-yellow' : 'bg-gray-200'}`} />
                  )}
                </div>
              )
            })}
          </div>

          {/* Etiquetas del flujo */}
          <div className="flex justify-between text-[10px] text-gray-400 mb-4">
            {FLUJO_ESTADOS.map(e => (
              <span
                key={e}
                className={`text-center ${estadoActual === e ? 'text-dm-black font-bold' : ''}`}
              >
                {ESTADOS_CITA[e]?.label}
              </span>
            ))}
          </div>

          {/* Botones de cambio de estado */}
          {puedeEditarEstado && estadoActual !== 'completada' && estadoActual !== 'cancelada' && (
            <div className="flex gap-2">
              {sigEstado && (
                <button
                  onClick={() => handleCambiarEstado(sigEstado)}
                  className="flex-1 flex items-center justify-center gap-1.5 btn-primary py-2 text-sm"
                >
                  <ChevronRight size={15} />
                  Marcar como {ESTADOS_CITA[sigEstado]?.label}
                </button>
              )}
              <button
                onClick={() => handleCambiarEstado('cancelada')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100
                           text-red-600 text-sm font-medium transition-colors cursor-pointer"
              >
                <XCircle size={15} />
                Cancelar
              </button>
            </div>
          )}

          {estadoActual === 'completada' && (
            <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
              <CheckCircle2 size={18} />
              Servicio completado
            </div>
          )}
          {estadoActual === 'cancelada' && (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <XCircle size={18} />
              Cita cancelada
            </div>
          )}
        </div>

        {/* Datos del cliente */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <User size={14} /> Cliente
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Nombre</span>
              <span className="font-medium text-dm-black">{cita.cliente?.nombre}</span>
            </div>
            {cita.cliente?.telefono && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Teléfono</span>
                <span className="font-medium text-dm-black">{cita.cliente.telefono}</span>
              </div>
            )}
          </div>
        </div>

        {/* Dirección */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <MapPin size={14} /> Dirección de visita
          </h3>
          <p className="text-sm text-dm-black font-medium">{cita.cliente?.direccion || '—'}</p>
        </div>

        {/* Servicio */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Wrench size={14} /> Servicio
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Tipo</span>
              <span className="font-medium text-dm-black">{cita.tipoServicio}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-400">Equipo</span>
              <span className="font-medium text-dm-black truncate max-w-[60%] text-right">{cita.equipo}</span>
            </div>
            {cita.tecnicoNombre && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Técnico</span>
                <span className="font-medium text-dm-black">{cita.tecnicoNombre}</span>
              </div>
            )}
            {cita.notas && (
              <div className="pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-400 mb-1">Notas</p>
                <p className="text-sm text-gray-700">{cita.notas}</p>
              </div>
            )}
          </div>
        </div>

        {/* Fecha y hora */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <Clock size={14} /> Fecha y hora de visita
          </h3>
          <p className="text-base font-bold text-dm-black">{formatFechaHora(cita.fechaVisita)}</p>
          <p className="text-xs text-gray-400 mt-0.5">Agendada el {formatFecha(cita.creadoEn)}</p>
        </div>

        {/* Acciones */}
        <div className="card space-y-2">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600
                         text-white font-semibold py-2.5 rounded-xl transition-colors text-sm"
            >
              <MessageCircle size={17} />
              Confirmar por WhatsApp
            </a>
          )}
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
        </div>

        {/* Historial */}
        {cita.historial?.length > 0 && (
          <div className="card">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Historial de estados
            </h3>
            <div className="space-y-2">
              {[...cita.historial].reverse().map((h, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${ESTADOS_CITA[h.estado]?.bg?.replace('bg-', 'bg-') ?? 'bg-gray-300'}`} />
                  <div className="flex-1">
                    <span className="font-medium text-dm-black">{ESTADOS_CITA[h.estado]?.label ?? h.estado}</span>
                    <span className="text-gray-400 text-xs ml-2">por {h.usuario}</span>
                  </div>
                  <span className="text-xs text-gray-400">{formatFecha(h.fecha)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* Modal de edición */}
      {editando && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">

            <div className="bg-dm-black px-5 py-4 flex items-center justify-between">
              <p className="text-white font-bold">Editar cita {cita.numeroCita}</p>
              <button onClick={() => setEditando(false)} className="text-gray-400 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4 overflow-y-auto max-h-[70vh]">

              {/* Cliente */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Nombre del cliente</label>
                <input
                  type="text"
                  value={editForm.clienteNombre}
                  onChange={e => setEditForm(f => ({ ...f, clienteNombre: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Teléfono</label>
                <input
                  type="tel"
                  value={editForm.clienteTelefono}
                  onChange={e => setEditForm(f => ({ ...f, clienteTelefono: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Dirección</label>
                <input
                  type="text"
                  value={editForm.clienteDireccion}
                  onChange={e => setEditForm(f => ({ ...f, clienteDireccion: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Tipo de servicio</label>
                <select
                  value={editForm.tipoServicio}
                  onChange={e => setEditForm(f => ({ ...f, tipoServicio: e.target.value }))}
                  className="input-base bg-white text-sm"
                  disabled={guardando}
                >
                  {TIPOS_SERVICIO.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Equipo / Artículo</label>
                <input
                  type="text"
                  value={editForm.equipo}
                  onChange={e => setEditForm(f => ({ ...f, equipo: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Fecha y hora de visita</label>
                <input
                  type="datetime-local"
                  value={editForm.fechaVisita}
                  onChange={e => setEditForm(f => ({ ...f, fechaVisita: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Técnico asignado</label>
                <select
                  value={editForm.tecnicoId}
                  onChange={e => seleccionarTecnico(e.target.value)}
                  className="input-base bg-white text-sm"
                  disabled={guardando}
                >
                  <option value="">— Sin asignar —</option>
                  {tecnicos.map(t => (
                    <option key={t.uid} value={t.uid}>{t.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Notas</label>
                <textarea
                  value={editForm.notas}
                  onChange={e => setEditForm(f => ({ ...f, notas: e.target.value }))}
                  rows={3}
                  className="input-base resize-none text-sm"
                  disabled={guardando}
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setEditando(false)}
                disabled={guardando}
                className="flex-1 btn-secondary py-2.5 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardar}
                disabled={guardando}
                className="flex-1 btn-primary py-2.5 text-sm flex items-center justify-center gap-2"
              >
                <Save size={15} />
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}
