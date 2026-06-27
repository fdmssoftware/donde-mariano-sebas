import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Menu, PlusCircle, Search, ClipboardList,
  SlidersHorizontal, Pencil, Eye, X, Save, Trash2, Printer,
} from 'lucide-react'
import { obtenerOrdenes, actualizarOrden, eliminarOrden, formatFecha } from '../../services/ordenesService'
import { obtenerUsuarios } from '../../services/usuariosService'
import { ESTADOS } from '../../constants/estados.jsx'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

function BadgeEstado({ estado }) {
  const cfg = ESTADOS[estado] ?? ESTADOS.recibido
  return (
    <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  )
}

export default function OrdenesLista() {
  const { esAdmin, esEncargado, user } = useAuth()
  const { showToast }                  = useToast()
  const { abierto, abrir, cerrar }     = useSidebar()
  const [searchParams, setSearchParams] = useSearchParams()

  const [todas, setTodas]         = useState([])
  const [filtradas, setFiltradas] = useState([])
  const [cargando, setCargando]   = useState(true)
  const [busqueda, setBusqueda]   = useState('')
  const [estadoFiltro, setEstado] = useState(searchParams.get('estado') ?? 'todos')
  const [mostrarFiltros, setMostrarFiltros] = useState(false)
  const [periodoFiltro, setPeriodo] = useState('todos') // todos | semana | mes | año

  // ── Modal edición ──────────────────────────────────────────────────────────
  const [modalOrden, setModalOrden]     = useState(null)
  const [tecnicos, setTecnicos]         = useState([])
  const [guardando, setGuardando]       = useState(false)
  const [editForm, setEditForm]         = useState({})
  const [eliminando, setEliminando]     = useState(null)

  useEffect(() => { cargar() }, [])

  useEffect(() => {
    const ahora = new Date()
    let res = todas

    // Filtro por período
    if (periodoFiltro !== 'todos') {
      res = res.filter(o => {
        const f = o.fechaIngreso?.toDate ? o.fechaIngreso.toDate() : new Date(o.fechaIngreso)
        if (!f) return false
        if (periodoFiltro === 'semana') {
          const inicio = new Date(ahora); inicio.setDate(ahora.getDate() - ahora.getDay())
          inicio.setHours(0,0,0,0)
          return f >= inicio
        }
        if (periodoFiltro === 'mes') {
          return f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear()
        }
        if (periodoFiltro === 'año') {
          return f.getFullYear() === ahora.getFullYear()
        }
        return true
      })
    }

    if (estadoFiltro !== 'todos') res = res.filter(o => o.estado === estadoFiltro)
    if (busqueda.trim()) {
      const b = busqueda.toLowerCase()
      res = res.filter(o =>
        o.cliente?.nombre?.toLowerCase().includes(b) ||
        o.equipo?.toLowerCase().includes(b) ||
        o.numeroOrden?.toLowerCase().includes(b) ||
        o.tecnicoNombre?.toLowerCase().includes(b)
      )
    }
    setFiltradas(res)
  }, [todas, busqueda, estadoFiltro, periodoFiltro])

  async function cargar() {
    setCargando(true)
    try { setTodas(await obtenerOrdenes()) }
    catch { setTodas([]) }
    finally { setCargando(false) }
  }

  function cambiarEstadoFiltro(e) {
    setEstado(e)
    setSearchParams(e !== 'todos' ? { estado: e } : {})
  }

  // ── Abrir modal de edición ─────────────────────────────────────────────────
  function abrirEdicion(orden) {
    setEditForm({
      tecnicoId:            orden.tecnicoId         ?? '',
      tecnicoNombre:        orden.tecnicoNombre      ?? '',
      diagnostico:          orden.diagnostico        ?? '',
      precio:               orden.precio != null ? String(orden.precio) : '',
      estado:               orden.estado             ?? 'recibido',
      fechaEntregaEstimada: orden.fechaEntregaEstimada
        ? new Date(orden.fechaEntregaEstimada).toISOString().split('T')[0]
        : '',
    })
    setModalOrden(orden)

    if (tecnicos.length === 0) {
      obtenerUsuarios()
        .then(lista => setTecnicos(lista.filter(u => u.activo && u.rol === 'tecnico')))
        .catch(() => {})
    }
  }

  function seleccionarTecnico(uid) {
    const t = tecnicos.find(u => u.uid === uid)
    setEditForm(f => ({ ...f, tecnicoId: uid, tecnicoNombre: t?.nombre ?? '' }))
  }

  async function handleEliminar(id) {
    try {
      await eliminarOrden(id)
      setTodas(prev => prev.filter(o => o.id !== id))
      showToast('Orden eliminada', 'info')
    } catch {
      showToast('Error al eliminar', 'error')
    } finally {
      setEliminando(null)
    }
  }

  async function handleGuardar() {
    setGuardando(true)
    try {
      const datos = {
        tecnicoId:   editForm.tecnicoId,
        tecnicoNombre: editForm.tecnicoNombre,
        diagnostico: editForm.diagnostico.trim(),
        estado:      editForm.estado,
        precio:      editForm.precio !== '' ? parseFloat(editForm.precio) : null,
        fechaEntregaEstimada: editForm.fechaEntregaEstimada
          ? new Date(editForm.fechaEntregaEstimada + 'T12:00:00').toISOString()
          : null,
      }

      // Si el estado cambia, agregar al historial
      if (datos.estado !== modalOrden.estado) {
        const entrada = { estado: datos.estado, fecha: new Date().toISOString(), usuario: user.nombre }
        datos.historial = [...(modalOrden.historial ?? []), entrada]
      }

      await actualizarOrden(modalOrden.id, datos)
      setTodas(prev => prev.map(o => o.id === modalOrden.id ? { ...o, ...datos } : o))
      showToast('Orden actualizada', 'success')
      setModalOrden(null)
    } catch {
      showToast('Error al guardar', 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar abierto={abierto} onCerrar={cerrar} />

      {/* Header */}
      <header className="bg-dm-black text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={abrir} className="text-gray-300 hover:text-white cursor-pointer">
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <ClipboardList size={18} className="text-dm-yellow" />
            <span className="font-semibold">Órdenes de trabajo</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white
                       text-sm px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            title="Imprimir listado"
          >
            <Printer size={15} />
            <span className="hidden sm:inline">Imprimir</span>
          </button>
          {(esAdmin || esEncargado) && (
            <Link
              to="/nueva-orden"
              className="flex items-center gap-1.5 bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black
                         font-semibold text-sm px-3 py-1.5 rounded-lg transition-colors"
            >
              <PlusCircle size={15} />
              <span className="hidden sm:inline">Nueva orden</span>
            </Link>
          )}
        </div>
      </header>

      <main className="px-4 py-5">

        {/* Búsqueda + filtro */}
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por cliente, equipo, N° orden..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="input-base pl-9 text-sm"
            />
          </div>
          <button
            onClick={() => setMostrarFiltros(f => !f)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer
              ${mostrarFiltros || estadoFiltro !== 'todos'
                ? 'bg-dm-yellow border-dm-yellow text-dm-black'
                : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
          >
            <SlidersHorizontal size={15} />
            <span className="hidden sm:inline">Filtrar</span>
          </button>
        </div>

        {/* Filtro por período */}
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          {[
            { key: 'todos',  label: 'Todas' },
            { key: 'semana', label: 'Esta semana' },
            { key: 'mes',    label: 'Este mes' },
            { key: 'año',    label: 'Este año' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setPeriodo(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors
                ${periodoFiltro === key
                  ? 'bg-dm-black text-dm-yellow border-dm-black'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Chips de estado */}
        {mostrarFiltros && (
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={() => cambiarEstadoFiltro('todos')}
              className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors
                ${estadoFiltro === 'todos' ? 'bg-dm-black text-white border-dm-black' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              Todos
            </button>
            {Object.entries(ESTADOS).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => cambiarEstadoFiltro(key)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors
                  ${estadoFiltro === key ? `${cfg.bg} ${cfg.text} border-transparent` : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
              >
                {cfg.label}
              </button>
            ))}
          </div>
        )}

        {/* Conteo */}
        <p className="text-xs text-gray-400 mb-3">
          {filtradas.length} orden{filtradas.length !== 1 ? 'es' : ''}
          {estadoFiltro !== 'todos' && ` · ${ESTADOS[estadoFiltro]?.label}`}
        </p>

        {/* Tabla */}
        {cargando ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
            Cargando...
          </div>
        ) : filtradas.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-12 text-center text-gray-400">
            <ClipboardList size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No hay órdenes{estadoFiltro !== 'todos' ? ' con ese estado' : ''}.</p>
            {(esAdmin || esEncargado) && (
              <Link to="/nueva-orden" className="text-dm-yellow text-sm hover:underline mt-1 inline-block">
                Crear la primera orden
              </Link>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-dm-black text-white text-xs uppercase tracking-wide">
                    <th className="px-3 py-3 text-left whitespace-nowrap">N° Orden</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Cliente</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Equipo</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Técnico</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Estado</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Diagnóstico</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">Valor</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">F. Ingreso</th>
                    <th className="px-3 py-3 text-left whitespace-nowrap">F. Entrega Est.</th>
                    <th className="px-3 py-3 text-center whitespace-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtradas.map((o, i) => (
                    <tr
                      key={o.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                    >
                      <td className="px-3 py-2.5 font-bold text-dm-black whitespace-nowrap">
                        {o.numeroOrden}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-dm-black">{o.cliente?.nombre}</p>
                        {o.cliente?.telefono && (
                          <p className="text-xs text-gray-400">{o.cliente.telefono}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 max-w-[140px]">
                        <p className="truncate text-dm-black">{o.equipo}</p>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                        {o.tecnicoNombre || <span className="text-gray-300 italic">Sin asignar</span>}
                      </td>
                      <td className="px-3 py-2.5">
                        <BadgeEstado estado={o.estado} />
                      </td>
                      <td className="px-3 py-2.5 max-w-[160px]">
                        <p className="truncate text-gray-600 text-xs">
                          {o.diagnostico || <span className="text-gray-300 italic">—</span>}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-gray-700">
                        {o.precio != null
                          ? <span className="font-semibold">${Number(o.precio).toLocaleString('es-CO')}</span>
                          : <span className="text-gray-300">—</span>
                        }
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-gray-500 text-xs">
                        {formatFecha(o.fechaIngreso)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-xs">
                        {o.fechaEntregaEstimada
                          ? <span className="text-blue-600 font-medium">{formatFecha(o.fechaEntregaEstimada)}</span>
                          : <span className="text-gray-300">—</span>
                        }
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Editar */}
                          <button
                            onClick={() => abrirEdicion(o)}
                            title="Editar orden"
                            className="p-1.5 rounded-lg bg-dm-yellow/10 hover:bg-dm-yellow text-dm-black
                                       transition-colors cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          {/* Ver detalle */}
                          <Link
                            to={`/ordenes/${o.id}`}
                            title="Ver detalle"
                            className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600
                                       transition-colors"
                          >
                            <Eye size={14} />
                          </Link>
                          {/* Eliminar — solo admin */}
                          {esAdmin && (
                            <button
                              onClick={() => setEliminando(o.id)}
                              title="Eliminar orden"
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-400
                                         transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ── Modal edición rápida ─────────────────────────────────────────────── */}
      {modalOrden && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">

            {/* Cabecera */}
            <div className="bg-dm-black px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-white font-bold">{modalOrden.numeroOrden}</p>
                <p className="text-gray-400 text-xs">{modalOrden.cliente?.nombre} — {modalOrden.equipo}</p>
              </div>
              <button onClick={() => setModalOrden(null)} className="text-gray-400 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4 overflow-y-auto max-h-[70vh]">

              {/* Estado */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Estado</label>
                <select
                  value={editForm.estado}
                  onChange={e => setEditForm(f => ({ ...f, estado: e.target.value }))}
                  className="input-base bg-white text-sm"
                  disabled={guardando}
                >
                  {Object.entries(ESTADOS).map(([key, cfg]) => (
                    <option key={key} value={key}>{cfg.label}</option>
                  ))}
                </select>
              </div>

              {/* Técnico */}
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

              {/* Diagnóstico */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Diagnóstico técnico</label>
                <textarea
                  value={editForm.diagnostico}
                  onChange={e => setEditForm(f => ({ ...f, diagnostico: e.target.value }))}
                  placeholder="Describe el diagnóstico del equipo..."
                  rows={3}
                  className="input-base resize-none text-sm"
                  disabled={guardando}
                />
              </div>

              {/* Valor */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Valor / Cotización</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    value={editForm.precio}
                    onChange={e => setEditForm(f => ({ ...f, precio: e.target.value }))}
                    placeholder="0"
                    className="input-base pl-7 text-sm"
                    disabled={guardando}
                  />
                </div>
              </div>

              {/* Fecha estimada de entrega */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Fecha estimada de entrega</label>
                <input
                  type="date"
                  value={editForm.fechaEntregaEstimada}
                  onChange={e => setEditForm(f => ({ ...f, fechaEntregaEstimada: e.target.value }))}
                  className="input-base text-sm"
                  disabled={guardando}
                />
              </div>

            </div>

            {/* Botones */}
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setModalOrden(null)}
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
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ── Listado para impresión ───────────────────────────────────────────── */}
      <div id="listado-impresion" style={{ display: 'none' }}>

        {/* Membrete */}
        <div style={{ display: 'flex', alignItems: 'center', borderBottom: '3px solid #1A1A1A', paddingBottom: 10, marginBottom: 10, gap: 14 }}>
          <img src="/logo.png" alt="Logo" style={{ width: 60, height: 60, objectFit: 'contain' }} />
          <div style={{ flex: 1 }}>
            <p style={{ margin: 0, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>FERRETERÍA</p>
            <p style={{ margin: '1px 0', fontSize: 15, fontWeight: 900, textTransform: 'uppercase' }}>DONDE MARIANO & SEBAS</p>
            <p style={{ margin: 0, fontSize: 9, color: '#555' }}>Electrónica · Cerrajería · Electricidad · Construcción</p>
            <p style={{ margin: '1px 0 0', fontSize: 9, color: '#555' }}>Calle 140A No. 7A-53 Belmira Plaza · Local 17 &nbsp;|&nbsp; Tel: (601) 614 1341 · (601) 627 3104 · Cel: 323 835 1895</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: 11, fontWeight: 700 }}>LISTADO DE ÓRDENES</p>
            <p style={{ margin: '2px 0 0', fontSize: 9, color: '#555' }}>
              {periodoFiltro === 'semana' ? 'Esta semana' : periodoFiltro === 'mes' ? 'Este mes' : periodoFiltro === 'año' ? 'Este año' : 'Todas'}
              {estadoFiltro !== 'todos' ? ` · ${ESTADOS[estadoFiltro]?.label}` : ''}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 9, color: '#555' }}>Impreso: {new Date().toLocaleDateString('es-CO')}</p>
            <p style={{ margin: '2px 0 0', fontSize: 9, fontWeight: 700 }}>{filtradas.length} orden(es)</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>N° Orden</th>
              <th>Cliente</th>
              <th>Teléfono</th>
              <th>Equipo</th>
              <th>Técnico</th>
              <th>Estado</th>
              <th>Diagnóstico</th>
              <th>Valor</th>
              <th>F. Ingreso</th>
              <th>F. Entrega Est.</th>
            </tr>
          </thead>
          <tbody>
            {filtradas.map(o => (
              <tr key={o.id}>
                <td style={{ fontWeight: 700 }}>{o.numeroOrden}</td>
                <td>{o.cliente?.nombre}</td>
                <td>{o.cliente?.telefono || '—'}</td>
                <td>{o.equipo}</td>
                <td>{o.tecnicoNombre || '—'}</td>
                <td>{ESTADOS[o.estado]?.label ?? o.estado}</td>
                <td>{o.diagnostico || '—'}</td>
                <td>{o.precio != null ? `$${Number(o.precio).toLocaleString('es-CO')}` : '—'}</td>
                <td>{formatFecha(o.fechaIngreso)}</td>
                <td>{o.fechaEntregaEstimada ? formatFecha(o.fechaEntregaEstimada) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pie */}
        <div style={{ marginTop: 16, borderTop: '1px solid #ccc', paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#888' }}>
          <span>"Excelencia, honestidad y servicio desde 1989"</span>
          <span>Sistema de gestión · Donde Mariano & Sebas</span>
        </div>
      </div>

      {/* ── Modal confirmar eliminación ──────────────────────────────────────── */}
      {eliminando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={22} className="text-red-500" />
            </div>
            <p className="font-bold text-dm-black text-base mb-1">¿Eliminar esta orden?</p>
            <p className="text-sm text-gray-500 mb-5">Esta acción no se puede deshacer.</p>
            <div className="flex gap-2">
              <button
                onClick={() => setEliminando(null)}
                className="flex-1 btn-secondary py-2.5 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleEliminar(eliminando)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors cursor-pointer"
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
