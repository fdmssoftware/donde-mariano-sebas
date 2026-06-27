import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Menu, PlusCircle, Search, CalendarDays,
  Eye, Trash2, MessageCircle, Calendar,
} from 'lucide-react'
import {
  obtenerCitas, eliminarCita, ESTADOS_CITA, formatFechaHora, googleCalendarUrl, whatsAppCita,
} from '../../services/citasService'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import Sidebar from '../common/Sidebar'
import useSidebar from '../../hooks/useSidebar'

function BadgeEstado({ estado }) {
  const cfg = ESTADOS_CITA[estado] ?? ESTADOS_CITA.pendiente
  return (
    <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  )
}

export default function CitasLista() {
  const { esAdmin, esEncargado } = useAuth()
  const { showToast }            = useToast()
  const { abierto, abrir, cerrar } = useSidebar()

  const [todas, setTodas]         = useState([])
  const [filtradas, setFiltradas] = useState([])
  const [cargando, setCargando]   = useState(true)
  const [busqueda, setBusqueda]   = useState('')
  const [estadoFiltro, setEstado] = useState('todos')
  const [periodoFiltro, setPeriodo] = useState('todos')
  const [eliminando, setEliminando] = useState(null)

  useEffect(() => { cargar() }, [])

  useEffect(() => {
    const ahora = new Date()
    let res = todas

    if (periodoFiltro !== 'todos') {
      res = res.filter(c => {
        const f = c.fechaVisita?.toDate ? c.fechaVisita.toDate() : new Date(c.fechaVisita)
        if (!f) return false
        if (periodoFiltro === 'semana') {
          const inicio = new Date(ahora); inicio.setDate(ahora.getDate() - ahora.getDay())
          inicio.setHours(0, 0, 0, 0)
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

    if (estadoFiltro !== 'todos') res = res.filter(c => c.estado === estadoFiltro)

    if (busqueda.trim()) {
      const b = busqueda.toLowerCase()
      res = res.filter(c =>
        c.cliente?.nombre?.toLowerCase().includes(b) ||
        c.equipo?.toLowerCase().includes(b) ||
        c.numeroCita?.toLowerCase().includes(b) ||
        c.tecnicoNombre?.toLowerCase().includes(b) ||
        c.cliente?.direccion?.toLowerCase().includes(b)
      )
    }

    setFiltradas(res)
  }, [todas, busqueda, estadoFiltro, periodoFiltro])

  async function cargar() {
    setCargando(true)
    try { setTodas(await obtenerCitas()) }
    catch { setTodas([]) }
    finally { setCargando(false) }
  }

  async function handleEliminar(id) {
    try {
      await eliminarCita(id)
      setTodas(prev => prev.filter(c => c.id !== id))
      showToast('Cita eliminada', 'info')
    } catch {
      showToast('Error al eliminar', 'error')
    } finally {
      setEliminando(null)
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
            <CalendarDays size={18} className="text-dm-yellow" />
            <span className="font-semibold">Servicios a domicilio</span>
          </div>
        </div>
        {(esAdmin || esEncargado) && (
          <Link
            to="/nueva-cita"
            className="flex items-center gap-1.5 bg-dm-yellow hover:bg-dm-yellow-dark text-dm-black
                       font-semibold text-sm px-3 py-1.5 rounded-lg transition-colors"
          >
            <PlusCircle size={15} />
            <span className="hidden sm:inline">Nueva cita</span>
          </Link>
        )}
      </header>

      <main className="px-4 py-5">

        {/* Búsqueda */}
        <div className="relative mb-3">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, equipo, dirección..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            className="input-base pl-9 text-sm w-full"
          />
        </div>

        {/* Filtro período */}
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

        {/* Filtro estado */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setEstado('todos')}
            className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors
              ${estadoFiltro === 'todos' ? 'bg-dm-black text-white border-dm-black' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
          >
            Todos
          </button>
          {Object.entries(ESTADOS_CITA).map(([key, cfg]) => (
            <button
              key={key}
              onClick={() => setEstado(key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition-colors
                ${estadoFiltro === key ? `${cfg.bg} ${cfg.text} border-transparent` : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        {/* Conteo */}
        <p className="text-xs text-gray-400 mb-3">
          {filtradas.length} cita{filtradas.length !== 1 ? 's' : ''}
        </p>

        {/* Tabla / Lista */}
        {cargando ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-400 text-sm">
            Cargando...
          </div>
        ) : filtradas.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm py-12 text-center text-gray-400">
            <CalendarDays size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No hay citas agendadas.</p>
            {(esAdmin || esEncargado) && (
              <Link to="/nueva-cita" className="text-dm-yellow text-sm hover:underline mt-1 inline-block">
                Agendar la primera cita
              </Link>
            )}
          </div>
        ) : (
          /* Cards en mobile, tabla en desktop */
          <>
            {/* Desktop: tabla */}
            <div className="hidden md:block bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-dm-black text-white text-xs uppercase tracking-wide">
                      <th className="px-3 py-3 text-left whitespace-nowrap">N° Cita</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Cliente</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Dirección</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Servicio</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Técnico</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Fecha / Hora</th>
                      <th className="px-3 py-3 text-left whitespace-nowrap">Estado</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtradas.map((c, i) => (
                      <tr
                        key={c.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}
                      >
                        <td className="px-3 py-2.5 font-bold text-dm-black whitespace-nowrap">{c.numeroCita}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <p className="font-medium text-dm-black">{c.cliente?.nombre}</p>
                          {c.cliente?.telefono && <p className="text-xs text-gray-400">{c.cliente.telefono}</p>}
                        </td>
                        <td className="px-3 py-2.5 max-w-[160px]">
                          <p className="truncate text-gray-600 text-xs">{c.cliente?.direccion || '—'}</p>
                        </td>
                        <td className="px-3 py-2.5 max-w-[140px]">
                          <p className="text-xs text-gray-500">{c.tipoServicio}</p>
                          <p className="truncate text-dm-black font-medium">{c.equipo}</p>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-gray-600">
                          {c.tecnicoNombre || <span className="text-gray-300 italic">Sin asignar</span>}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap text-gray-500 text-xs">
                          {formatFechaHora(c.fechaVisita)}
                        </td>
                        <td className="px-3 py-2.5">
                          <BadgeEstado estado={c.estado} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* WhatsApp */}
                            {c.cliente?.telefono && (
                              <a
                                href={whatsAppCita(c)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Enviar WhatsApp"
                                className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-600 transition-colors"
                              >
                                <MessageCircle size={14} />
                              </a>
                            )}
                            {/* Google Calendar */}
                            <a
                              href={googleCalendarUrl(c)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Agregar a Google Calendar"
                              className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                            >
                              <Calendar size={14} />
                            </a>
                            {/* Ver detalle */}
                            <Link
                              to={`/citas/${c.id}`}
                              title="Ver detalle"
                              className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                            >
                              <Eye size={14} />
                            </Link>
                            {/* Eliminar */}
                            {esAdmin && (
                              <button
                                onClick={() => setEliminando(c.id)}
                                title="Eliminar cita"
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 transition-colors cursor-pointer"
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

            {/* Mobile: cards */}
            <div className="md:hidden space-y-3">
              {filtradas.map(c => (
                <div key={c.id} className="bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-dm-black text-sm">{c.numeroCita}</p>
                      <p className="font-medium text-dm-black">{c.cliente?.nombre}</p>
                      {c.cliente?.telefono && <p className="text-xs text-gray-400">{c.cliente.telefono}</p>}
                    </div>
                    <BadgeEstado estado={c.estado} />
                  </div>
                  <div className="space-y-1 mb-3">
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Servicio:</span> {c.tipoServicio} — {c.equipo}
                    </p>
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Dirección:</span> {c.cliente?.direccion || '—'}
                    </p>
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Fecha:</span> {formatFechaHora(c.fechaVisita)}
                    </p>
                    {c.tecnicoNombre && (
                      <p className="text-xs text-gray-500">
                        <span className="font-medium">Técnico:</span> {c.tecnicoNombre}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {c.cliente?.telefono && (
                      <a
                        href={whatsAppCita(c)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5
                                   bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition-colors"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                    )}
                    <a
                      href={googleCalendarUrl(c)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5
                                 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition-colors"
                    >
                      <Calendar size={13} /> Calendar
                    </a>
                    <Link
                      to={`/citas/${c.id}`}
                      className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5
                                 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors ml-auto"
                    >
                      <Eye size={13} /> Ver
                    </Link>
                    {esAdmin && (
                      <button
                        onClick={() => setEliminando(c.id)}
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Modal confirmar eliminación */}
      {eliminando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-3">
              <Trash2 size={22} className="text-red-500" />
            </div>
            <p className="font-bold text-dm-black text-base mb-1">¿Eliminar esta cita?</p>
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
