import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Menu, ChevronLeft, Pencil, Save, X,
  User, Wrench, CalendarDays, CalendarCheck2,
  DollarSign, ClipboardList, History, ChevronDown, MessageCircle, Printer,
} from 'lucide-react'
import { obtenerOrden, actualizarOrden, cambiarEstado, formatFecha } from '../../services/ordenesService'
import { obtenerUsuarios } from '../../services/usuariosService'
import { ESTADOS } from '../../constants/estados.jsx'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'
import ComprobanteOrden from './ComprobanteOrden'
import FotosOrden from './FotosOrden'

// Transiciones de estado permitidas por rol
const SIGUIENTE_ESTADO = {
  recibido:       'en_diagnostico',
  en_diagnostico: 'en_reparacion',
  en_reparacion:  'listo',
  listo:          'entregado',
  entregado:      null,
  cancelado:      null,
}

function InfoFila({ icono, label, valor, resaltado }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-gray-400 flex-shrink-0 mt-0.5">{icono}</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className={`text-sm font-medium mt-0.5 ${resaltado ? 'text-dm-yellow font-bold text-base' : 'text-dm-black'}`}>
          {valor ?? '—'}
        </p>
      </div>
    </div>
  )
}

export default function OrdenDetalle() {
  const { id }                     = useParams()
  const navigate                   = useNavigate()
  const { user, esAdmin, esEncargado, puedeVerPrecios } = useAuth()
  const { showToast }              = useToast()
  const { abierto, abrir, cerrar } = useSidebar()

  const [orden, setOrden]             = useState(null)
  const [cargando, setCargando]       = useState(true)
  const [errorMsg, setErrorMsg]       = useState('')
  const [cambiandoEstado, setCambEst] = useState(false)
  const [editandoPrecio, setEditP]    = useState(false)
  const [precioInput, setPrecioInput] = useState('')
  const [editandoObs, setEditObs]     = useState(false)
  const [obsInput, setObsInput]       = useState('')
  const [editandoDiag, setEditDiag]   = useState(false)
  const [diagInput, setDiagInput]     = useState('')
  const [verHistorial, setVerHist]    = useState(false)
  const [cancelando, setCancelando]   = useState(false)
  const [verComprobante, setVerComprobante] = useState(false)

  // ── Editar orden (campos base) ─────────────────────────────────────────────
  const [editandoOrden, setEditandoOrden] = useState(false)
  const [tecnicos, setTecnicos]           = useState([])
  const [guardandoOrden, setGuardandoOrden] = useState(false)
  const [editForm, setEditForm]           = useState({})

  // ── WhatsApp aviso de estado ──────────────────────────────────────────────
  function enviarWhatsApp() {
    const tel = orden.cliente?.telefono?.replace(/\D/g, '')
    if (!tel) { alert('Esta orden no tiene teléfono registrado.'); return }
    const numero = tel.startsWith('57') ? tel : `57${tel}`
    const cfg = ESTADOS[orden.estado] ?? ESTADOS.recibido

    const msg = [
      `🛠️ *DONDE MARIANO & SEBAS*`,
      `*Actualización de su equipo*`,
      ``,
      `📋 *N° de recibo:* ${orden.numeroOrden}`,
      `🔧 *Equipo:* ${orden.equipo}`,
      ``,
      `📌 *Estado actual:* ${cfg.label}`,
      orden.diagnostico ? `🔍 *Diagnóstico:* ${orden.diagnostico}` : null,
      orden.precio != null ? `💰 *Valor:* $${Number(orden.precio).toLocaleString('es-CO')}` : null,
      ``,
      orden.estado === 'listo'
        ? `✅ _Su equipo está listo para retirar. ¡Le esperamos!_`
        : `_Seguimos trabajando en su equipo. Le avisaremos ante cualquier novedad._`,
    ].filter(Boolean).join('\n')

    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const esMiOrden = orden?.tecnicoId === user?.uid
  const puedeEditar = esAdmin || esEncargado || esMiOrden

  const montadoRef = useRef(true)
  useEffect(() => {
    montadoRef.current = true
    cargar()
    return () => { montadoRef.current = false }
  }, [id])

  async function cargar() {
    setCargando(true)
    setErrorMsg('')
    try {
      const o = await obtenerOrden(id)
      if (!montadoRef.current) return
      if (!o) {
        setErrorMsg('Orden no encontrada')
        return
      }
      setOrden(o)
    } catch (err) {
      if (!montadoRef.current) return
      setErrorMsg('Error al cargar: ' + (err?.message ?? String(err)))
    } finally {
      if (montadoRef.current) setCargando(false)
    }
  }

  // ── Cambiar estado ─────────────────────────────────────────────────────────
  async function handleCambiarEstado() {
    const siguiente = SIGUIENTE_ESTADO[orden.estado]
    if (!siguiente) return
    setCambEst(true)
    try {
      const datos = await cambiarEstado(id, siguiente, user.nombre, orden)
      setOrden(o => ({ ...o, ...datos }))
      showToast(`Estado actualizado: ${ESTADOS[siguiente].label}`, 'success')
    } catch {
      showToast('Error al cambiar estado', 'error')
    } finally {
      setCambEst(false)
    }
  }

  async function handleCancelar() {
    setCancelando(true)
    try {
      const datos = await cambiarEstado(id, 'cancelado', user.nombre, orden)
      setOrden(o => ({ ...o, ...datos }))
      showToast('Orden cancelada', 'info')
    } catch {
      showToast('Error al cancelar', 'error')
    } finally {
      setCancelando(false)
    }
    setCancelando(false)
  }

  // ── Guardar precio ─────────────────────────────────────────────────────────
  async function handleGuardarPrecio() {
    const val = parseFloat(precioInput.replace(/[^0-9.]/g, ''))
    if (isNaN(val) || val < 0) { showToast('Precio inválido', 'error'); return }
    try {
      await actualizarOrden(id, { precio: val })
      setOrden(o => ({ ...o, precio: val }))
      setEditP(false)
      showToast('Precio guardado', 'success')
    } catch {
      showToast('Error al guardar precio', 'error')
    }
  }

  // ── Guardar diagnóstico ────────────────────────────────────────────────────
  async function handleGuardarDiag() {
    try {
      await actualizarOrden(id, { diagnostico: diagInput.trim() })
      setOrden(o => ({ ...o, diagnostico: diagInput.trim() }))
      setEditDiag(false)
      showToast('Diagnóstico guardado', 'success')
    } catch {
      showToast('Error al guardar diagnóstico', 'error')
    }
  }

  // ── Guardar observaciones ─────────────────────────────────────────────────
  async function handleGuardarObs() {
    try {
      await actualizarOrden(id, { observaciones: obsInput.trim() })
      setOrden(o => ({ ...o, observaciones: obsInput.trim() }))
      setEditObs(false)
      showToast('Observaciones guardadas', 'success')
    } catch {
      showToast('Error al guardar', 'error')
    }
  }

  // ── Abrir modal edición ────────────────────────────────────────────────────
  function abrirEdicion() {
    setEditForm({
      clienteNombre:   orden.cliente?.nombre   ?? '',
      clienteTelefono: orden.cliente?.telefono ?? '',
      equipo:          orden.equipo            ?? '',
      problema:        orden.problema          ?? '',
      tecnicoId:       orden.tecnicoId         ?? '',
      tecnicoNombre:   orden.tecnicoNombre     ?? '',
      fechaIngreso:    orden.fechaIngreso
        ? new Date(orden.fechaIngreso).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
    })
    if (tecnicos.length === 0) {
      obtenerUsuarios()
        .then(lista => setTecnicos(lista.filter(u => u.activo && u.rol === 'tecnico')))
        .catch(() => {})
    }
    setEditandoOrden(true)
  }

  function setEdit(campo, valor) {
    setEditForm(f => ({ ...f, [campo]: valor }))
  }

  function seleccionarTecnicoEdit(uid) {
    const t = tecnicos.find(u => u.uid === uid)
    setEditForm(f => ({ ...f, tecnicoId: uid, tecnicoNombre: t?.nombre ?? '' }))
  }

  async function handleGuardarEdicion() {
    if (!editForm.clienteNombre.trim()) { showToast('El nombre del cliente es obligatorio', 'error'); return }
    if (!editForm.equipo.trim())        { showToast('El equipo es obligatorio', 'error'); return }
    if (!editForm.problema.trim())      { showToast('El problema es obligatorio', 'error'); return }
    setGuardandoOrden(true)
    try {
      const datos = {
        cliente:       { nombre: editForm.clienteNombre.trim(), telefono: editForm.clienteTelefono.trim() },
        equipo:        editForm.equipo.trim(),
        problema:      editForm.problema.trim(),
        tecnicoId:     editForm.tecnicoId,
        tecnicoNombre: editForm.tecnicoNombre,
        fechaIngreso:  new Date(editForm.fechaIngreso + 'T12:00:00').toISOString(),
      }
      await actualizarOrden(id, datos)
      setOrden(o => ({ ...o, ...datos }))
      setEditandoOrden(false)
      showToast('Orden actualizada', 'success')
    } catch {
      showToast('Error al guardar', 'error')
    } finally {
      setGuardandoOrden(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  if (cargando) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-dm-yellow border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (errorMsg) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow p-6 max-w-sm w-full text-center">
          <p className="text-red-500 font-medium mb-2">Error</p>
          <p className="text-sm text-gray-500 mb-4">{errorMsg}</p>
          <button onClick={() => navigate('/ordenes')} className="btn-primary text-sm">
            Volver a órdenes
          </button>
        </div>
      </div>
    )
  }
  if (!orden) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-dm-yellow border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const cfgEstado    = ESTADOS[orden.estado] ?? ESTADOS.recibido
  const siguienteEst = SIGUIENTE_ESTADO[orden.estado]
  const cfgSiguiente = siguienteEst ? ESTADOS[siguienteEst] : null
  const terminada    = orden.estado === 'entregado' || orden.estado === 'cancelado'

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center gap-3 sticky top-0 z-20">
        <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
          <Menu size={22} />
        </button>
        <button onClick={() => navigate('/ordenes')} className="text-gray-300 hover:text-white cursor-pointer">
          <ChevronLeft size={22} />
        </button>
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate">{orden.numeroOrden}</p>
          <p className="text-xs text-gray-400 truncate">{orden.cliente?.nombre} — {orden.equipo}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setVerComprobante(true)}
            className="text-gray-300 hover:text-dm-yellow cursor-pointer"
            title="Ver / Imprimir comprobante"
          >
            <Printer size={18} />
          </button>
          {orden.cliente?.telefono && (
            <button
              onClick={enviarWhatsApp}
              className="text-gray-300 hover:text-green-400 cursor-pointer"
              title="Enviar WhatsApp al cliente"
            >
              <MessageCircle size={18} />
            </button>
          )}
          {(esAdmin || esEncargado) && !terminada && (
            <button
              onClick={abrirEdicion}
              className="text-gray-300 hover:text-dm-yellow cursor-pointer"
              title="Editar orden"
            >
              <Pencil size={17} />
            </button>
          )}
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${cfgEstado.bg} ${cfgEstado.text}`}>
            {cfgEstado.label}
          </span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-4">

        {/* Cambiar estado — acción principal */}
        {puedeEditar && !terminada && (
          <div className="card bg-dm-black border-0">
            <p className="text-gray-400 text-xs mb-2">Estado actual</p>
            <div className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg mb-4 ${cfgEstado.bg} ${cfgEstado.text}`}>
              {cfgEstado.icon} {cfgEstado.label}
            </div>
            {cfgSiguiente && (
              <div className="flex gap-2">
                <button
                  onClick={handleCambiarEstado}
                  disabled={cambiandoEstado}
                  className="flex-1 btn-primary text-sm py-2.5"
                >
                  {cambiandoEstado ? 'Actualizando...' : `Pasar a: ${cfgSiguiente.label}`}
                </button>
                {(esAdmin || esEncargado) && (
                  <button
                    onClick={handleCancelar}
                    disabled={cancelando}
                    className="px-3 py-2.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-sm cursor-pointer transition-colors"
                    title="Cancelar orden"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Datos del cliente */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Cliente</h3>
          <InfoFila icono={<User size={15} />}         label="Nombre"    valor={orden.cliente?.nombre} />
          <InfoFila icono={<User size={15} />}         label="Teléfono"  valor={orden.cliente?.telefono} />
          <InfoFila icono={<Wrench size={15} />}       label="Equipo"    valor={orden.equipo} />
          <InfoFila icono={<ClipboardList size={15} />} label="Problema reportado" valor={orden.problema} />
        </div>

        {/* Fechas */}
        <div className="card">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Fechas</h3>
          <InfoFila
            icono={<CalendarDays size={15} />}
            label="Fecha de ingreso"
            valor={formatFecha(orden.fechaIngreso)}
          />
          {orden.fechaEntregaEstimada && (
            <InfoFila
              icono={<CalendarCheck2 size={15} />}
              label="Entrega estimada"
              valor={formatFecha(orden.fechaEntregaEstimada)}
            />
          )}
          <InfoFila
            icono={<CalendarCheck2 size={15} />}
            label="Fecha de arreglo"
            valor={orden.fechaArreglo ? formatFecha(orden.fechaArreglo) : 'Pendiente'}
          />
          <InfoFila
            icono={<User size={15} />}
            label="Técnico asignado"
            valor={orden.tecnicoNombre || 'Sin asignar'}
          />
        </div>

        {/* Diagnóstico — editable por técnico/admin/encargado */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Diagnóstico</h3>
            {puedeEditar && !terminada && !editandoDiag && (
              <button
                onClick={() => { setDiagInput(orden.diagnostico ?? ''); setEditDiag(true) }}
                className="text-gray-400 hover:text-dm-yellow cursor-pointer"
              >
                <Pencil size={14} />
              </button>
            )}
          </div>
          {editandoDiag ? (
            <div className="space-y-2">
              <textarea
                value={diagInput}
                onChange={e => setDiagInput(e.target.value)}
                rows={3}
                placeholder="Describe el diagnóstico técnico..."
                className="input-base resize-none text-sm"
                autoFocus
              />
              <div className="flex gap-2">
                <button onClick={() => setEditDiag(false)} className="btn-secondary text-sm flex-1 py-1.5">Cancelar</button>
                <button onClick={handleGuardarDiag} className="btn-primary text-sm flex-1 py-1.5">Guardar</button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">{orden.diagnostico || <span className="text-gray-300 italic">Sin diagnóstico aún</span>}</p>
          )}
        </div>

        {/* Precio — solo rol con puedeVerPrecios o el técnico asignado puede cargarlo */}
        {(puedeVerPrecios || esMiOrden) && (
          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Precio / Cotización</h3>
              {puedeEditar && !terminada && !editandoPrecio && (
                <button
                  onClick={() => { setPrecioInput(orden.precio != null ? String(orden.precio) : ''); setEditP(true) }}
                  className="text-gray-400 hover:text-dm-yellow cursor-pointer"
                >
                  <Pencil size={14} />
                </button>
              )}
            </div>
            {editandoPrecio ? (
              <div className="space-y-2">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    value={precioInput}
                    onChange={e => setPrecioInput(e.target.value)}
                    placeholder="0"
                    className="input-base pl-7 text-sm"
                    autoFocus
                    min="0"
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditP(false)} className="btn-secondary text-sm flex-1 py-1.5">Cancelar</button>
                  <button onClick={handleGuardarPrecio} className="btn-primary text-sm flex-1 py-1.5">Guardar</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <DollarSign size={16} className="text-dm-yellow" />
                <span className={`font-bold text-lg ${orden.precio != null ? 'text-dm-black' : 'text-gray-300'}`}>
                  {orden.precio != null
                    ? `$ ${Number(orden.precio).toLocaleString('es-CO')}`
                    : 'Sin cotización'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Observaciones */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Observaciones</h3>
            {puedeEditar && !terminada && !editandoObs && (
              <button
                onClick={() => { setObsInput(orden.observaciones ?? ''); setEditObs(true) }}
                className="text-gray-400 hover:text-dm-yellow cursor-pointer"
              >
                <Pencil size={14} />
              </button>
            )}
          </div>
          {editandoObs ? (
            <div className="space-y-2">
              <textarea
                value={obsInput}
                onChange={e => setObsInput(e.target.value)}
                rows={3}
                placeholder="Notas internas, repuestos usados..."
                className="input-base resize-none text-sm"
                autoFocus
              />
              <div className="flex gap-2">
                <button onClick={() => setEditObs(false)} className="btn-secondary text-sm flex-1 py-1.5">Cancelar</button>
                <button onClick={handleGuardarObs} className="btn-primary text-sm flex-1 py-1.5">Guardar</button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">{orden.observaciones || <span className="text-gray-300 italic">Sin observaciones</span>}</p>
          )}
        </div>

        {/* Fotos del equipo */}
        <FotosOrden
          ordenId={id}
          fotos={orden.fotos ?? []}
          onActualizar={urls => setOrden(o => ({ ...o, fotos: urls }))}
        />

        {/* Historial de estados */}
        <div className="card">
          <button
            onClick={() => setVerHist(v => !v)}
            className="flex items-center justify-between w-full cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <History size={15} className="text-gray-400" />
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Historial</h3>
            </div>
            <ChevronDown
              size={15}
              className={`text-gray-400 transition-transform ${verHistorial ? 'rotate-180' : ''}`}
            />
          </button>

          {verHistorial && (
            <div className="mt-3 space-y-2">
              {(orden.historial ?? []).map((h, i) => {
                const cfg = ESTADOS[h.estado] ?? ESTADOS.recibido
                return (
                  <div key={i} className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${cfg.bg?.replace('bg-', 'bg-').replace('-50', '-400')}`} />
                    <div>
                      <p className="text-sm font-medium text-dm-black">{cfg.label}</p>
                      <p className="text-xs text-gray-400">
                        {formatFecha(h.fecha)} · {h.usuario}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </main>

      {/* ── Comprobante / Imprimir ───────────────────────────────────────── */}
      {verComprobante && (
        <ComprobanteOrden
          orden={orden}
          onCerrar={() => setVerComprobante(false)}
        />
      )}

      {/* ── Modal editar orden ─────────────────────────────────────────── */}
      {editandoOrden && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm px-0 sm:px-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">

            {/* Cabecera */}
            <div className="bg-dm-black px-5 py-4 flex items-center justify-between">
              <p className="text-white font-semibold">Editar orden</p>
              <button onClick={() => setEditandoOrden(false)} className="text-gray-400 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4 overflow-y-auto max-h-[70vh]">

              {/* Cliente */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Cliente</label>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editForm.clienteNombre}
                    onChange={e => setEdit('clienteNombre', e.target.value)}
                    placeholder="Nombre del cliente"
                    className="input-base text-sm"
                    disabled={guardandoOrden}
                  />
                  <input
                    type="tel"
                    value={editForm.clienteTelefono}
                    onChange={e => setEdit('clienteTelefono', e.target.value)}
                    placeholder="Teléfono (opcional)"
                    className="input-base text-sm"
                    disabled={guardandoOrden}
                  />
                </div>
              </div>

              {/* Equipo */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Equipo</label>
                <input
                  type="text"
                  value={editForm.equipo}
                  onChange={e => setEdit('equipo', e.target.value)}
                  placeholder="Descripción del equipo"
                  className="input-base text-sm"
                  disabled={guardandoOrden}
                />
              </div>

              {/* Problema */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Problema</label>
                <textarea
                  value={editForm.problema}
                  onChange={e => setEdit('problema', e.target.value)}
                  rows={3}
                  className="input-base text-sm resize-none"
                  disabled={guardandoOrden}
                />
              </div>

              {/* Técnico */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Técnico asignado</label>
                <select
                  value={editForm.tecnicoId}
                  onChange={e => seleccionarTecnicoEdit(e.target.value)}
                  className="input-base bg-white text-sm"
                  disabled={guardandoOrden}
                >
                  <option value="">— Sin asignar —</option>
                  {tecnicos.map(t => (
                    <option key={t.uid} value={t.uid}>{t.nombre}</option>
                  ))}
                </select>
              </div>

              {/* Fecha ingreso */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Fecha de ingreso</label>
                <input
                  type="date"
                  value={editForm.fechaIngreso}
                  onChange={e => setEdit('fechaIngreso', e.target.value)}
                  className="input-base text-sm"
                  disabled={guardandoOrden}
                />
              </div>

            </div>

            {/* Botones */}
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setEditandoOrden(false)}
                disabled={guardandoOrden}
                className="flex-1 btn-secondary py-2.5 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleGuardarEdicion}
                disabled={guardandoOrden}
                className="flex-1 btn-primary py-2.5 text-sm"
              >
                {guardandoOrden ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
